import ExpoModulesCore
import SwiftUI
import UIKit
#if canImport(Translation)
import Translation
#endif

// Translates text on the iPhone with Apple's own Translation (iOS 18 and later). The language packs are Apple's: they are downloaded once, after a
// system sheet asks the person, and after that no internet is needed and the text never leaves the phone.
// The same five calls as the Android part: downloaded, download, remove, translate. "supported" says whether this iPhone can do it at all.
// Languages are two-letter codes such as "zh", "id", "ar". Apple does not have every language the Android list has; those are simply "not available".

private let packCodes = ["id", "zh", "ar", "th", "vi", "tl", "hi", "ta", "bn", "ur", "ja", "ko", "tr", "fa", "es", "fr", "de", "pt", "ru", "it", "nl", "sw"]

#if canImport(Translation)
// Keeps the end of one job in one place, so a job is finished once only (by its work or by the time limit).
@available(iOS 18.0, *)
@MainActor
private final class Job {
  var finished = false
  var text: String? = nil
}

@available(iOS 18.0, *)
private struct HiddenRunner: View {
  let config: TranslationSession.Configuration
  let action: @MainActor (TranslationSession) async -> Void
  var body: some View {
    Color.clear
      .frame(width: 1, height: 1)
      .translationTask(config) { session in
        await action(session)
      }
  }
}

@available(iOS 18.0, *)
@MainActor
private enum Xlate {
  static func lang(_ code: String) -> Locale.Language {
    switch code {
    case "zh": return Locale.Language(identifier: "zh-Hans")
    case "pt": return Locale.Language(identifier: "pt-BR")
    default: return Locale.Language(identifier: code)
    }
  }

  static func top() -> UIViewController? {
    let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
    let win = scenes.flatMap { $0.windows }.first { $0.isKeyWindow } ?? scenes.first?.windows.first
    var t = win?.rootViewController
    while let p = t?.presentedViewController { t = p }
    return t
  }

  // Apple's status for this pair of languages.
  static func status(_ from: String, _ to: String) async -> LanguageAvailability.Status {
    return await LanguageAvailability().status(from: lang(from), to: lang(to))
  }

  // Runs `work` inside a translation session. The session only exists inside a view, so a hidden 1 point view is put on the screen for the
  // moment it takes, and taken away again. Gives false when the work failed or did not finish in time.
  static func withSession(from: String, to: String, seconds: UInt64, job: Job, _ work: @escaping @MainActor (TranslationSession) async -> Bool) async -> Bool {
    guard let host = top() else { return false }
    let config = TranslationSession.Configuration(source: lang(from), target: lang(to))
    return await withCheckedContinuation { (cont: CheckedContinuation<Bool, Never>) in
      let hc = UIHostingController(rootView: AnyView(EmptyView()))
      let finish: @MainActor (Bool) -> Void = { ok in
        if job.finished { return }
        job.finished = true
        hc.willMove(toParent: nil)
        hc.view.removeFromSuperview()
        hc.removeFromParent()
        cont.resume(returning: ok)
      }
      hc.rootView = AnyView(HiddenRunner(config: config) { session in
        let ok = await work(session)
        finish(ok)
      })
      hc.view.backgroundColor = .clear
      hc.view.isUserInteractionEnabled = false
      hc.view.frame = CGRect(x: 0, y: 0, width: 1, height: 1)
      host.addChild(hc)
      host.view.addSubview(hc.view)
      hc.didMove(toParent: host)
      Task { @MainActor in
        try? await Task.sleep(nanoseconds: seconds * 1_000_000_000)
        finish(false)
      }
    }
  }
}
#endif

public class MlTranslateModule: Module {
  private static var supported: Bool {
    #if canImport(Translation)
    if #available(iOS 18.0, *) { return true }
    #endif
    return false
  }

  public func definition() -> ModuleDefinition {
    Name("MlTranslate")

    // False on an iPhone older than iOS 18, so the screens can say it is not available there.
    Constants(["supported": MlTranslateModule.supported])

    // Language packs already on the phone, for example ["id", "zh"].
    AsyncFunction("downloaded") { (promise: Promise) in
      #if canImport(Translation)
      if #available(iOS 18.0, *) {
        Task { @MainActor in
          var out: [String] = []
          for c in packCodes {
            if await Xlate.status(c, "en") == .installed { out.append(c) }
          }
          promise.resolve(out)
        }
        return
      }
      #endif
      promise.resolve([String]())
    }

    // The languages Apple's translator has at all, as two-letter codes. Apple has no Bahasa Malaysia, for example.
    AsyncFunction("languages") { (promise: Promise) in
      #if canImport(Translation)
      if #available(iOS 18.0, *) {
        Task { @MainActor in
          let all = await LanguageAvailability().supportedLanguages
          var out = Set<String>()
          for l in all { if let c = l.languageCode?.identifier { out.insert(c) } }
          promise.resolve(Array(out))
        }
        return
      }
      #endif
      promise.resolve([String]())
    }

    // Downloads the pack for one language (the English side comes with it). Apple asks the person first. Resolves true when it is ready.
    AsyncFunction("download") { (lang: String, promise: Promise) in
      #if canImport(Translation)
      if #available(iOS 18.0, *) {
        Task { @MainActor in
          let st = await Xlate.status(lang, "en")
          if st == .installed { promise.resolve(true); return }
          if st == .unsupported { promise.resolve(false); return }
          let job = Job()
          _ = await Xlate.withSession(from: lang, to: "en", seconds: 300, job: job) { session in
            do { try await session.prepareTranslation(); return true } catch { return false }
          }
          promise.resolve(await Xlate.status(lang, "en") == .installed)
        }
        return
      }
      #endif
      promise.resolve(false)
    }

    // Apple's packs are managed in Settings, so the app cannot remove one.
    AsyncFunction("remove") { (lang: String, promise: Promise) in
      promise.resolve(false)
    }

    // Translates one piece of text. Rejects when a pack is missing, so the caller can fall back to the original text.
    AsyncFunction("translate") { (text: String, from: String, to: String, promise: Promise) in
      #if canImport(Translation)
      if #available(iOS 18.0, *) {
        Task { @MainActor in
          if await Xlate.status(from, to) != .installed {
            promise.reject("E_PACK", "The language pack is not on this phone")
            return
          }
          let job = Job()
          let ok = await Xlate.withSession(from: from, to: to, seconds: 60, job: job) { session in
            do {
              let r = try await session.translate(text)
              job.text = r.targetText
              return true
            } catch { return false }
          }
          if ok, let t = job.text { promise.resolve(t) } else { promise.reject("E_TRANSLATE", "Could not translate") }
        }
        return
      }
      #endif
      promise.reject("E_TRANSLATE", "Translation needs iOS 18 or later")
    }
  }
}
