import ExpoModulesCore
import PDFKit
import UIKit

// Draws the pages of a PDF as pictures on the iPhone, with Apple's own PDFKit. Nothing is sent online.
// Same two calls as the Android part: pageCount(path) and render(path, page, width, png, outPath).
public class PdfRenderModule: Module {
  private func open(_ path: String) -> (PDFDocument?, String?) {
    guard let doc = PDFDocument(url: URL(fileURLWithPath: path)) else { return (nil, "E_OPEN") }
    if doc.isLocked { return (nil, "E_PASSWORD") }
    return (doc, nil)
  }

  public func definition() -> ModuleDefinition {
    Name("PdfRender")

    // How many pages the PDF has.
    AsyncFunction("pageCount") { (path: String, promise: Promise) in
      let (doc, err) = self.open(path)
      if let d = doc {
        promise.resolve(d.pageCount)
      } else if err == "E_PASSWORD" {
        promise.reject("E_PASSWORD", "The PDF has a password")
      } else {
        promise.reject("E_OPEN", "Could not open the PDF")
      }
    }

    // Draws one page (counted from 0) on a white background, "width" pixels wide, and saves it as a JPEG or a PNG at outPath.
    AsyncFunction("render") { (path: String, page: Int, width: Int, png: Bool, outPath: String, promise: Promise) in
      let (doc, err) = self.open(path)
      guard let d = doc else {
        promise.reject(err ?? "E_OPEN", err == "E_PASSWORD" ? "The PDF has a password" : "Could not open the PDF")
        return
      }
      if page < 0 || page >= d.pageCount || d.page(at: page) == nil {
        promise.reject("E_PAGE", "No such page")
        return
      }
      guard let p = d.page(at: page) else { return }
      autoreleasepool {
        let w = CGFloat(min(max(width, 200), 3000))
        var box = p.bounds(for: .mediaBox)
        // A page turned by 90 or 270 degrees is drawn with its sides swapped.
        if p.rotation % 180 != 0 { box = CGRect(x: 0, y: 0, width: box.height, height: box.width) }
        if box.width <= 0 || box.height <= 0 {
          promise.reject("E_RENDER", "Could not draw the page")
          return
        }
        let h = max(1, (w * box.height / box.width).rounded())
        let size = CGSize(width: w, height: h)
        let fmt = UIGraphicsImageRendererFormat()
        fmt.scale = 1
        fmt.opaque = true
        let img = UIGraphicsImageRenderer(size: size, format: fmt).image { ctx in
          UIColor.white.setFill()
          ctx.fill(CGRect(origin: .zero, size: size))
          p.thumbnail(of: size, for: .mediaBox).draw(in: CGRect(origin: .zero, size: size))
        }
        let data: Data? = png ? img.pngData() : img.jpegData(compressionQuality: 0.92)
        guard let bytes = data else {
          promise.reject("E_RENDER", "Could not draw the page")
          return
        }
        do {
          try bytes.write(to: URL(fileURLWithPath: outPath), options: .atomic)
          promise.resolve(outPath)
        } catch {
          promise.reject("E_RENDER", "Could not save the picture")
        }
      }
    }
  }
}
