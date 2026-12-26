import AppKit
import CoreGraphics
import Foundation

let size = CGSize(width: 1024, height: 1024)
let colorSpace = CGColorSpaceCreateDeviceRGB()

guard let ctx = CGContext(
  data: nil,
  width: Int(size.width),
  height: Int(size.height),
  bitsPerComponent: 8,
  bytesPerRow: 0,
  space: colorSpace,
  bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
) else {
  fatalError("Failed to create CGContext")
}

// Clear transparent canvas
ctx.clear(CGRect(origin: .zero, size: size))

// Apple HIG macOS squircle bounds: 824x824 centered inside 1024x1024
let iconRect = CGRect(x: 100, y: 100, width: 824, height: 824)
let cornerRadius: CGFloat = 186
let squirclePath = CGPath(
  roundedRect: iconRect,
  cornerWidth: cornerRadius,
  cornerHeight: cornerRadius,
  transform: nil
)

// Subtle ambient drop shadow
ctx.saveGState()
ctx.setShadow(
  offset: CGSize(width: 0, height: -20),
  blur: 42,
  color: CGColor(red: 0, green: 0, blue: 0, alpha: 0.45)
)
ctx.addPath(squirclePath)
ctx.setFillColor(CGColor(red: 0.04, green: 0.07, blue: 0.13, alpha: 1.0))
ctx.fillPath()
ctx.restoreGState()

// Clip to squircle for background & glow
ctx.saveGState()
ctx.addPath(squirclePath)
ctx.clip()

// Deep obsidian-sapphire vertical gradient
let bgColors = [
  CGColor(red: 0.09, green: 0.16, blue: 0.28, alpha: 1.0),
  CGColor(red: 0.045, green: 0.085, blue: 0.16, alpha: 1.0),
  CGColor(red: 0.025, green: 0.045, blue: 0.095, alpha: 1.0)
] as CFArray
let bgGradient = CGGradient(colorsSpace: colorSpace, colors: bgColors, locations: [0.0, 0.55, 1.0])!
ctx.drawLinearGradient(
  bgGradient,
  start: CGPoint(x: 512, y: 924),
  end: CGPoint(x: 512, y: 100),
  options: []
)

// Soft cyan/teal radial aurora glow in center-top
let glowColors = [
  CGColor(red: 0.18, green: 0.72, blue: 0.96, alpha: 0.34),
  CGColor(red: 0.12, green: 0.80, blue: 0.74, alpha: 0.12),
  CGColor(red: 0.0, green: 0.0, blue: 0.0, alpha: 0.0)
] as CFArray
let glowGradient = CGGradient(colorsSpace: colorSpace, colors: glowColors, locations: [0.0, 0.5, 1.0])!
ctx.drawRadialGradient(
  glowGradient,
  startCenter: CGPoint(x: 490, y: 560),
  startRadius: 20,
  endCenter: CGPoint(x: 512, y: 512),
  endRadius: 430,
  options: []
)

// Subtle geometric soundwave-flow emblem (5 sculpted capsule bars)
struct WaveBar {
  let x: CGFloat
  let centerY: CGFloat
  let width: CGFloat
  let height: CGFloat
  let topColor: CGColor
  let bottomColor: CGColor
}

let cCyanLight = CGColor(red: 0.49, green: 0.86, blue: 1.0, alpha: 1.0)
let cCyan = CGColor(red: 0.22, green: 0.74, blue: 0.97, alpha: 1.0)
let cTeal = CGColor(red: 0.18, green: 0.83, blue: 0.75, alpha: 1.0)
let cDeepTeal = CGColor(red: 0.06, green: 0.54, blue: 0.68, alpha: 1.0)

let bars: [WaveBar] = [
  WaveBar(x: 286, centerY: 490, width: 66, height: 196, topColor: cCyan, bottomColor: cDeepTeal),
  WaveBar(x: 392, centerY: 540, width: 66, height: 344, topColor: cCyanLight, bottomColor: cCyan),
  WaveBar(x: 498, centerY: 500, width: 72, height: 432, topColor: cCyanLight, bottomColor: cTeal),
  WaveBar(x: 608, centerY: 465, width: 66, height: 320, topColor: cTeal, bottomColor: cDeepTeal),
  WaveBar(x: 714, centerY: 505, width: 66, height: 176, topColor: cCyanLight, bottomColor: cTeal)
]

for bar in bars {
  let rect = CGRect(
    x: bar.x - bar.width / 2,
    y: bar.centerY - bar.height / 2,
    width: bar.width,
    height: bar.height
  )
  let barPath = CGPath(
    roundedRect: rect,
    cornerWidth: bar.width / 2,
    cornerHeight: bar.width / 2,
    transform: nil
  )

  // Soft neon glow behind each bar
  ctx.saveGState()
  ctx.setShadow(
    offset: .zero,
    blur: 28,
    color: CGColor(red: 0.22, green: 0.78, blue: 0.96, alpha: 0.45)
  )
  ctx.addPath(barPath)
  ctx.setFillColor(bar.topColor)
  ctx.fillPath()
  ctx.restoreGState()

  // Crisp gradient fill
  ctx.saveGState()
  ctx.addPath(barPath)
  ctx.clip()
  let grad = CGGradient(
    colorsSpace: colorSpace,
    colors: [bar.topColor, bar.bottomColor] as CFArray,
    locations: [0.0, 1.0]
  )!
  ctx.drawLinearGradient(
    grad,
    start: CGPoint(x: bar.x, y: rect.maxY),
    end: CGPoint(x: bar.x, y: rect.minY),
    options: []
  )
  ctx.restoreGState()
}

// Champagne gold 4-point AI intelligence sparkle in upper-right
let sx: CGFloat = 716
let sy: CGFloat = 720
let outerR: CGFloat = 62
let innerR: CGFloat = 17
let star = CGMutablePath()
star.move(to: CGPoint(x: sx, y: sy + outerR))
star.addQuadCurve(to: CGPoint(x: sx + outerR, y: sy), control: CGPoint(x: sx + innerR, y: sy + innerR))
star.addQuadCurve(to: CGPoint(x: sx, y: sy - outerR), control: CGPoint(x: sx + innerR, y: sy - innerR))
star.addQuadCurve(to: CGPoint(x: sx - outerR, y: sy), control: CGPoint(x: sx - innerR, y: sy - innerR))
star.addQuadCurve(to: CGPoint(x: sx, y: sy + outerR), control: CGPoint(x: sx - innerR, y: sy + innerR))
star.closeSubpath()

ctx.saveGState()
ctx.setShadow(
  offset: .zero,
  blur: 24,
  color: CGColor(red: 0.98, green: 0.76, blue: 0.24, alpha: 0.7)
)
ctx.addPath(star)
ctx.setFillColor(CGColor(red: 0.99, green: 0.82, blue: 0.36, alpha: 1.0))
ctx.fillPath()
ctx.restoreGState()

// Crisp inner glass rim border
ctx.addPath(squirclePath)
ctx.setLineWidth(5)
ctx.setStrokeColor(CGColor(red: 1.0, green: 1.0, blue: 1.0, alpha: 0.16))
ctx.strokePath()

ctx.restoreGState()

guard let cgImage = ctx.makeImage() else {
  fatalError("Failed to create CGImage")
}

let outDir = URL(fileURLWithPath: FileManager.default.currentDirectoryPath).appendingPathComponent("build")
try FileManager.default.createDirectory(at: outDir, withIntermediateDirectories: true)
let pngUrl = outDir.appendingPathComponent("icon.png")

let rep = NSBitmapImageRep(cgImage: cgImage)
guard let pngData = rep.representation(using: .png, properties: [:]) else {
  fatalError("Failed to encode PNG")
}
try pngData.write(to: pngUrl)
print("Generated icon:", pngUrl.path)
