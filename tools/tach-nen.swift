// Tách vật khỏi nền bằng Vision của macOS (14 trở lên). swift tools/tach-nen.swift a.png b.png … → a-m.png (mặt nạ trắng đen, cùng cỡ)
import AppKit
import CoreImage
import Vision

let ctx = CIContext()
for path in CommandLine.arguments.dropFirst() {
  guard let img = NSImage(contentsOfFile: path), let cg = img.cgImage(forProposedRect: nil, context: nil, hints: nil) else { print("không mở được", path); continue }
  let work = VNImageRequestHandler(cgImage: cg), ask = VNGenerateForegroundInstanceMaskRequest()
  do {
    try work.perform([ask]); guard let found = ask.results?.first else { print("không thấy vật", path); continue }
    let mask = CIImage(cvPixelBuffer: try found.generateScaledMaskForImage(forInstances: found.allInstances, from: work))
    try ctx.writePNGRepresentation(of: mask, to: URL(fileURLWithPath: path.replacingOccurrences(of: ".png", with: "-m.png")), format: .L8, colorSpace: CGColorSpaceCreateDeviceGray())
  } catch { print("hỏng", path, error.localizedDescription) }
}
