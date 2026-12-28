package com.rockbarkbolt.game;

import android.content.Context;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.wifi.WifiManager;
import android.webkit.JavascriptInterface;
import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.InterfaceAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.LinkedBlockingQueue;

/**
 * Carries lines of text between phones on the same Wi-Fi, for www/js/room.js. The host listens on TCP and calls out
 * once a second over UDP so that others find it. Nothing here goes beyond the local network: other addresses are refused.
 * The page calls the @JavascriptInterface methods; news goes back through Page.news(kind, id, text).
 */
class Wifi {
  interface Page { void news(String kind, int id, String text); }

  private static final int PORT = 47810, CALL = 47811, LONGEST = 256 * 1024, MOST = 8;
  private static final String MARK = "RBB1|", STOP = new String("stop");
  private final Context app;
  private final Page page;
  private final Map<Integer, Peer> peers = new ConcurrentHashMap<>();
  private int lastId;
  private volatile ServerSocket server;
  private volatile DatagramSocket ear;
  private volatile String call = "";
  private volatile int session;
  private WifiManager.MulticastLock lock;

  Wifi(Context context, Page page) { app = context.getApplicationContext(); this.page = page; }

  private interface Work { void run() throws IOException; }
  private static void thread(Work w) { Thread t = new Thread(() -> { try { w.run(); } catch (IOException | RuntimeException e) { /* closed, or nothing to be done */ } }); t.setDaemon(true); t.start(); }

  // ---- hosting ----
  @JavascriptInterface public synchronized void host() {
    stop(); final int now = session;
    thread(() -> {
      ServerSocket s = new ServerSocket();
      try { s.setReuseAddress(true); s.bind(new InetSocketAddress(PORT)); } catch (IOException e) { s.close(); if (now == session) page.news("fail", 0, "This phone could not open a room. Close other copies of the game and try again"); return; }
      synchronized (this) { if (now != session) { s.close(); return; } server = s; }
      page.news("address", 0, address()); thread(() -> callOut(now));
      while (now == session) { Socket c = s.accept(); if (!local(c.getInetAddress()) || peers.size() >= MOST) c.close(); else add(c, now); }
    });
  }
  /** What the once-a-second call says about the room. */
  @JavascriptInterface public void announce(String text) { call = text.replace('\n', ' '); }

  private void callOut(int now) throws IOException {
    try (DatagramSocket s = new DatagramSocket()) {
      s.setBroadcast(true); String was = "";
      while (now == session) {
        byte[] b = (MARK + call).getBytes(StandardCharsets.UTF_8);
        for (InterfaceAddress a : addresses()) try { s.send(new DatagramPacket(b, b.length, a.getBroadcast(), CALL)); } catch (IOException e) { /* this network is down, others may not be */ }
        String is = address(); if (!is.equals(was)) { was = is; page.news("address", 0, is); }
        try { Thread.sleep(1000); } catch (InterruptedException e) { return; }
      }
    }
  }

  // ---- finding and joining ----
  @JavascriptInterface public synchronized void find() {
    stop(); final int now = session;
    // Phones ignore calls that are not addressed to them unless asked not to.
    try { WifiManager w = (WifiManager) app.getSystemService(Context.WIFI_SERVICE); lock = w.createMulticastLock("rooms"); lock.setReferenceCounted(false); lock.acquire(); } catch (RuntimeException e) { lock = null; }
    thread(() -> {
      DatagramSocket s = new DatagramSocket(null); s.setReuseAddress(true); s.bind(new InetSocketAddress(CALL));
      synchronized (this) { if (now != session) { s.close(); return; } ear = s; }
      byte[] b = new byte[600];
      while (now == session) {
        DatagramPacket p = new DatagramPacket(b, b.length); s.receive(p); String t = new String(b, 0, p.getLength(), StandardCharsets.UTF_8);
        if (t.startsWith(MARK) && local(p.getAddress())) page.news("found", 0, p.getAddress().getHostAddress() + "|" + t.substring(MARK.length()));
      }
    });
  }
  @JavascriptInterface public synchronized void join(String address) {
    stop(); final int now = session;
    thread(() -> {
      if (!address.matches("\\d{1,3}(\\.\\d{1,3}){3}")) { page.news("fail", 0, "That is not an address. It looks like 192.168.1.20"); return; }
      InetAddress to = InetAddress.getByName(address); if (!local(to)) { page.news("fail", 0, "That address is not on your Wi-Fi"); return; }
      // Go over the Wi-Fi by name first: one without internet may not be the phone's usual way out.
      for (Network n : wifi()) try { Socket c = n.getSocketFactory().createSocket(); c.connect(new InetSocketAddress(to, PORT), 4000); if (now == session) add(c, now); else c.close(); return; } catch (IOException e) { /* try the usual way */ }
      Socket c = new Socket();
      try { c.connect(new InetSocketAddress(to, PORT), 4000); if (now == session) add(c, now); else c.close(); } catch (IOException e) { c.close(); if (now == session) page.news("fail", 0, "Could not reach that room. Check that both phones are on the same Wi-Fi"); }
    });
  }

  // ---- talking ----
  @JavascriptInterface public void send(int id, String text) { Peer p = peers.get(id); if (p != null) p.out.offer(text); }
  @JavascriptInterface public void drop(int id) { Peer p = peers.get(id); if (p != null) p.out.offer(STOP); }
  @JavascriptInterface public synchronized void stop() {
    session++; call = ""; for (Peer p : peers.values()) p.out.offer(STOP); peers.clear();
    try { if (server != null) server.close(); } catch (IOException e) { /* gone anyway */ } server = null; if (ear != null) ear.close(); ear = null;
    if (lock != null && lock.isHeld()) lock.release(); lock = null;
  }

  private void add(Socket c, int now) throws IOException {
    c.setTcpNoDelay(true); c.setKeepAlive(true); final Peer p; synchronized (this) { if (now != session) { c.close(); return; } p = new Peer(c, ++lastId, now); peers.put(p.id, p); }
    page.news("open", p.id, ""); thread(p::write); thread(p::read);
  }

  /** One phone at the other end. Lines wait in out, and STOP closes the line once those before it have gone. */
  private class Peer {
    final Socket s; final int id, now; final LinkedBlockingQueue<String> out = new LinkedBlockingQueue<>();
    Peer(Socket s, int id, int now) { this.s = s; this.id = id; this.now = now; }
    void write() throws IOException {
      try { for (;;) { String t = out.take(); if (t == STOP) break; s.getOutputStream().write((t.replace('\n', ' ') + "\n").getBytes(StandardCharsets.UTF_8)); } s.shutdownOutput(); Thread.sleep(300); } catch (InterruptedException e) { /* closing */ } finally { s.close(); }
    }
    void read() {
      try {
        InputStream in = new BufferedInputStream(s.getInputStream()); ByteArrayOutputStream line = new ByteArrayOutputStream();
        for (int c; (c = in.read()) >= 0; ) { if (c != '\n') { line.write(c); if (line.size() > LONGEST) break; } else { if (now == session) page.news("data", id, line.toString("UTF-8")); line.reset(); } }
      } catch (IOException e) { /* the line went dead */ }
      out.offer(STOP); boolean had = peers.remove(id) != null; if (had && now == session) page.news("close", id, "");
    }
  }

  // ---- networks ----
  private static boolean local(InetAddress a) { return a instanceof Inet4Address && (a.isSiteLocalAddress() || a.isLinkLocalAddress()); }
  private List<Network> wifi() {
    List<Network> l = new ArrayList<>(); ConnectivityManager m = (ConnectivityManager) app.getSystemService(Context.CONNECTIVITY_SERVICE);
    for (Network n : m.getAllNetworks()) { NetworkCapabilities c = m.getNetworkCapabilities(n); if (c != null && c.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)) l.add(n); } return l;
  }
  /** This phone's places on local networks it can call out on: Wi-Fi, or its own hotspot. */
  private static List<InterfaceAddress> addresses() {
    List<InterfaceAddress> l = new ArrayList<>();
    try { for (NetworkInterface n : Collections.list(NetworkInterface.getNetworkInterfaces())) if (n.isUp() && !n.isLoopback() && !n.isPointToPoint()) for (InterfaceAddress a : n.getInterfaceAddresses()) if (a.getBroadcast() != null && local(a.getAddress())) l.add(a); } catch (IOException e) { /* no network */ }
    return l;
  }
  private static String address() { for (InterfaceAddress a : addresses()) return a.getAddress().getHostAddress(); return ""; }
}
