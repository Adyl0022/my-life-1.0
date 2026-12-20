Pod::Spec.new do |s|
  s.name           = 'PdfRender'
  s.version        = '1.0.0'
  s.summary        = 'Draws the pages of a PDF as pictures on the iPhone (Apple PDFKit).'
  s.description    = 'Draws the pages of a PDF as pictures on the iPhone with Apple PDFKit. Nothing is sent online.'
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

  s.source_files = "**/*.{h,m,swift}"
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }
end
