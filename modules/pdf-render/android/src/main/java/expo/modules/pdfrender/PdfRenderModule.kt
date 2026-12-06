package expo.modules.pdfrender

import android.graphics.Bitmap
import android.graphics.Color
import android.graphics.pdf.PdfRenderer
import android.os.ParcelFileDescriptor
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.io.FileOutputStream

// Draws the pages of a PDF as pictures on the phone, with the system PDF renderer. Nothing is sent online.
class PdfRenderModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("PdfRender")

    // How many pages the PDF has.
    AsyncFunction("pageCount") { path: String, promise: Promise ->
      var fd: ParcelFileDescriptor? = null
      var r: PdfRenderer? = null
      try {
        val f: ParcelFileDescriptor = ParcelFileDescriptor.open(File(path), ParcelFileDescriptor.MODE_READ_ONLY)
        fd = f
        val rr = PdfRenderer(f)
        r = rr
        promise.resolve(rr.pageCount)
      } catch (e: SecurityException) {
        promise.reject("E_PASSWORD", "The PDF has a password", e)
      } catch (e: Throwable) {
        promise.reject("E_OPEN", "Could not open the PDF", e)
      } finally {
        try { r?.close() } catch (e: Throwable) { }
        try { fd?.close() } catch (e: Throwable) { }
      }
    }

    // Draws one page (counted from 0) on a white background, "width" pixels wide, and saves it as a JPEG or a PNG at outPath.
    AsyncFunction("render") { path: String, page: Int, width: Int, png: Boolean, outPath: String, promise: Promise ->
      var fd: ParcelFileDescriptor? = null
      var r: PdfRenderer? = null
      var bmp: Bitmap? = null
      try {
        val f: ParcelFileDescriptor = ParcelFileDescriptor.open(File(path), ParcelFileDescriptor.MODE_READ_ONLY)
        fd = f
        val rr = PdfRenderer(f)
        r = rr
        if (page < 0 || page >= rr.pageCount) {
          promise.reject("E_PAGE", "No such page", null)
        } else {
          val p = rr.openPage(page)
          try {
            val w = if (width < 200) 200 else if (width > 3000) 3000 else width
            val h = Math.max(1, Math.round(w.toFloat() * p.height.toFloat() / p.width.toFloat()))
            val b: Bitmap = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
            bmp = b
            b.eraseColor(Color.WHITE)
            p.render(b, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY)
            val out = File(outPath)
            FileOutputStream(out).use { s ->
              if (png) b.compress(Bitmap.CompressFormat.PNG, 100, s) else b.compress(Bitmap.CompressFormat.JPEG, 92, s)
            }
          } finally {
            p.close()
          }
          promise.resolve(outPath)
        }
      } catch (e: SecurityException) {
        promise.reject("E_PASSWORD", "The PDF has a password", e)
      } catch (e: Throwable) {
        promise.reject("E_RENDER", "Could not draw the page", e)
      } finally {
        try { bmp?.recycle() } catch (e: Throwable) { }
        try { r?.close() } catch (e: Throwable) { }
        try { fd?.close() } catch (e: Throwable) { }
      }
    }
  }
}
