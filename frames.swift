import AVFoundation
import AppKit
let a = CommandLine.arguments
let g = AVAssetImageGenerator(asset: AVURLAsset(url: URL(fileURLWithPath: a[1])))
g.appliesPreferredTrackTransform = true; g.maximumSize = CGSize(width: 960, height: 960)
let t = Double(a[3])!
let c = try g.copyCGImage(at: CMTime(seconds: t, preferredTimescale: 600), actualTime: nil)
try NSBitmapImageRep(cgImage: c).representation(using: .jpeg, properties: [.compressionFactor: 0.8])!.write(to: URL(fileURLWithPath: a[2]))
