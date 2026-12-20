Pod::Spec.new do |s|
  s.name           = 'MlTranslate'
  s.version        = '1.0.0'
  s.summary        = 'Translates text on the iPhone (Apple Translation, iOS 18 and later).'
  s.description    = 'Translates text on the iPhone with Apple Translation. The language packs are Apple\'s and are kept on the phone.'
  s.license        = 'MIT'
  s.author         = 'My Life 1.0'
  s.homepage       = 'https://github.com/Adyl0022/my-life-1.0'
  s.platforms      = {
    :ios => '16.4'
  }
  s.swift_version  = '5.9'
  s.source         = { git: 'https://github.com/Adyl0022/my-life-1.0.git' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  # The Translation framework only exists on iOS 18 and later, so it is loaded only when it is there (the app still opens on older iPhones).
  s.weak_frameworks = 'Translation'

  s.source_files = "**/*.{h,m,swift}"
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }
end
