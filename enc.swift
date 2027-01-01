import AVFoundation
import AppKit
let dir = CommandLine.arguments[1], out = URL(fileURLWithPath: CommandLine.arguments[2]), tmp = URL(fileURLWithPath: dir + "/silent.mp4")
try? FileManager.default.removeItem(at: tmp); try? FileManager.default.removeItem(at: out)
let w = try AVAssetWriter(outputURL: tmp, fileType: .mp4)
let i = AVAssetWriterInput(mediaType: .video, outputSettings: [AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: 1920, AVVideoHeightKey: 1080, AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: 9_000_000]])
let ad = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: i, sourcePixelBufferAttributes: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA, kCVPixelBufferWidthKey as String: 1920, kCVPixelBufferHeightKey as String: 1080])
w.add(i); w.startWriting(); w.startSession(atSourceTime: .zero)
for n in 0..<600 { autoreleasepool {
  while !i.isReadyForMoreMediaData { usleep(1000) }
  let s = CGImageSourceCreateWithURL(URL(fileURLWithPath: String(format: "%@/fr/%04d.jpg", dir, n)) as CFURL, nil)!, c = CGImageSourceCreateImageAtIndex(s, 0, nil)!
  var b: CVPixelBuffer?; CVPixelBufferPoolCreatePixelBuffer(nil, ad.pixelBufferPool!, &b); CVPixelBufferLockBaseAddress(b!, [])
  let x = CGContext(data: CVPixelBufferGetBaseAddress(b!), width: 1920, height: 1080, bitsPerComponent: 8, bytesPerRow: CVPixelBufferGetBytesPerRow(b!), space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue)!
  x.draw(c, in: CGRect(x: 0, y: 0, width: 1920, height: 1080)); CVPixelBufferUnlockBaseAddress(b!, [])
  ad.append(b!, withPresentationTime: CMTime(value: CMTimeValue(n), timescale: 30)) } }
i.markAsFinished(); let g = DispatchSemaphore(value: 0); w.finishWriting { g.signal() }; g.wait()
let m = AVMutableComposition(), va = AVURLAsset(url: tmp), aa = AVURLAsset(url: URL(fileURLWithPath: dir + "/mix.wav")), r = CMTimeRange(start: .zero, duration: CMTime(value: 20, timescale: 1))
try m.addMutableTrack(withMediaType: .video, preferredTrackID: 1)!.insertTimeRange(r, of: va.tracks(withMediaType: .video)[0], at: .zero)
try m.addMutableTrack(withMediaType: .audio, preferredTrackID: 2)!.insertTimeRange(r, of: aa.tracks(withMediaType: .audio)[0], at: .zero)
let e = AVAssetExportSession(asset: m, presetName: AVAssetExportPreset1920x1080)!; e.outputURL = out; e.outputFileType = .mp4; e.exportAsynchronously { g.signal() }; g.wait(); print(e.status.rawValue, e.error ?? "ok")
