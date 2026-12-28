package app.padi;

import static org.junit.Assert.*;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.util.Base64;
import android.util.Log;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.io.*;
import java.util.concurrent.*;
import org.junit.Test;
import org.junit.runner.RunWith;

/** Runs the real site in the real app: plays a real video file, then a YouTube video, taps the camera, and looks at the saved picture. */
@RunWith(AndroidJUnit4.class)
public class CaptureTest {
    MainActivity act;
    String js(String code) throws Exception {
        CompletableFuture<String> f = new CompletableFuture<>();
        act.runOnUiThread(() -> act.web.evaluateJavascript(code, f::complete));
        return f.get(30, TimeUnit.SECONDS);
    }
    boolean until(String cond, int secs) throws Exception { for (int i = 0; i < secs * 2; i++) { if ("true".equals(js("!!(" + cond + ")"))) return true; Thread.sleep(500); } return false; }
    File dir() { return InstrumentationRegistry.getInstrumentation().getTargetContext().getExternalFilesDir(null); }
    void save(Bitmap b, String n) throws Exception { try (OutputStream o = new FileOutputStream(new File(dir(), n))) { b.compress(Bitmap.CompressFormat.PNG, 90, o); } }
    void screen(String n) throws Exception { Bitmap b = InstrumentationRegistry.getInstrumentation().getUiAutomation().takeScreenshot(); if (b != null) save(b, n); }
    void say(String s) throws Exception { Log.i("PADI", s); try (FileWriter w = new FileWriter(new File(dir(), "log.txt"), true)) { w.write(s + "\n"); } }
    Bitmap lastPic() throws Exception {
        js("window.__d='';(async()=>{const i=[...document.querySelectorAll('[data-pic]')].pop();const b=await pics.get(i.dataset.pic);const r=new FileReader();r.onload=()=>window.__d=r.result.split(',')[1];r.readAsDataURL(b)})()");
        assertTrue(until("window.__d", 10));
        byte[] x = Base64.decode(js("window.__d").replace("\"", ""), 0);
        return BitmapFactory.decodeByteArray(x, 0, x.length);
    }
    @Test public void capture() throws Exception {
        try (ActivityScenario<MainActivity> s = ActivityScenario.launch(MainActivity.class)) {
            s.onActivity(a -> act = a);
            assertTrue("page loads", until("document.querySelector('#app') && document.querySelector('#app').children.length && window.PadiApp", 60));
            say("webview " + js("navigator.userAgent"));
            js("document.querySelector('[data-act=demo]').click()");
            assertTrue(until("document.querySelector('.next')", 10));
            js("document.querySelector('.next').click()");
            assertTrue(until("document.querySelector('#snap')", 10));
            InputStream in = InstrumentationRegistry.getInstrumentation().getContext().getAssets().open("bars.mp4");
            ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] buf = new byte[8192]; for (int n; (n = in.read(buf)) > 0; ) o.write(buf, 0, n);
            js("document.querySelector('#vid').innerHTML='<video muted loop playsinline style=\"position:absolute;inset:0;width:100%;height:100%\" src=\"data:video/mp4;base64," + Base64.encodeToString(o.toByteArray(), Base64.NO_WRAP) + "\"></video>';document.querySelector('#vid video').play()");
            say("test video plays " + until("document.querySelector('#vid video').currentTime>1", 30));
            screen("1-page.png");
            js("document.querySelector('#snap').click()");
            assertTrue("picture lands in notes", until("document.querySelectorAll('[data-pic]').length===1", 20));
            Bitmap b = lastPic(); save(b, "2-captured.png"); check("portrait", b); Thread.sleep(1500); screen("3-notes.png");
            js("document.querySelector('[data-act=full]').click()"); Thread.sleep(3500);
            say("full " + js("innerWidth+'x'+innerHeight+' '+document.body.className")); screen("4-full.png");
            js("document.querySelector('#snap').click()");
            assertTrue("full screen picture", until("document.querySelectorAll('[data-pic]').length===2", 20));
            b = lastPic(); save(b, "5-captured-full.png"); check("full", b);
            say("back handled " + js("padiBack()")); Thread.sleep(2500); screen("6-after-back.png"); Thread.sleep(5000); say("after back " + js("innerWidth+'x'+innerHeight+' scale '+visualViewport.scale+' '+document.body.className")); say("view " + act.web.getWidth() + "x" + act.web.getHeight()); screen("6b-after-back-later.png");
            // Real YouTube. Reported, not required: a data-centre address can be refused.
            js("document.querySelector('#course').click()"); Thread.sleep(500); js("document.querySelector('#sbody [data-act=add]').click()"); Thread.sleep(500);
            js("document.querySelector('#url').value='https://www.youtube.com/watch?v=M7lc1UVf-VE';document.querySelector('[data-act=doadd]').click()"); Thread.sleep(1500);
            js("document.querySelector('.next').click()"); Thread.sleep(9000); js("document.querySelector('#play').click()"); Thread.sleep(12000);
            say("youtube time " + js("document.querySelector('#t0').textContent+' of '+document.querySelector('#t1').textContent+' '+(document.querySelector('#msg')?.innerText||'')")); screen("7-youtube.png");
            js("document.querySelector('#snap').click()"); say("youtube picture " + until("document.querySelectorAll('[data-pic]').length>0", 15) + " " + js("document.querySelector('#hint').textContent"));
            try { save(lastPic(), "8-youtube-captured.png"); } catch (Throwable t) { say("no youtube picture"); }
        } catch (Throwable t) { say("FAILED " + t); screen("9-failed.png"); throw t; }
    }
    /** The clip is four vertical stripes: red, green, blue, white. */
    void check(String n, Bitmap b) throws Exception {
        int y = b.getHeight() / 2, w = b.getWidth(); int[] c = {b.getPixel(w / 8, y), b.getPixel(w * 3 / 8, y), b.getPixel(w * 5 / 8, y), b.getPixel(w * 7 / 8, y)};
        say(n + " " + w + "x" + b.getHeight() + String.format(" %06x %06x %06x %06x", c[0] & 0xffffff, c[1] & 0xffffff, c[2] & 0xffffff, c[3] & 0xffffff));
        int[] want = {0xff0000, 0x00ff00, 0x0000ff, 0xffffff};
        for (int i = 0; i < 4; i++) for (int k = 0; k < 24; k += 8) assertEquals(n + " stripe " + i, (want[i] >> k & 255) > 127, (c[i] >> k & 255) > 127);
    }
}
