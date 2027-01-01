// squeeze in out shortSide videoBps start duration(0=all) audio(0/1)
import AVFoundation
let a = CommandLine.arguments, out = URL(fileURLWithPath: a[2]); try? FileManager.default.removeItem(at: out)
let s = AVURLAsset(url: URL(fileURLWithPath: a[1])), vt = s.tracks(withMediaType: .video)[0], comp = AVMutableVideoComposition(propertiesOf: s)
comp.colorPrimaries = AVVideoColorPrimaries_ITU_R_709_2; comp.colorTransferFunction = AVVideoTransferFunction_ITU_R_709_2; comp.colorYCbCrMatrix = AVVideoYCbCrMatrix_ITU_R_709_2
let z = comp.renderSize, k = min(1, Double(a[3])! / min(z.width, z.height)), W = Int(z.width * k / 2) * 2, H = Int(z.height * k / 2) * 2
let r = try AVAssetReader(asset: s); let st = CMTime(seconds: Double(a[5])!, preferredTimescale: 600), d = Double(a[6])!
r.timeRange = CMTimeRange(start: st, duration: d > 0 ? CMTimeMinimum(CMTime(seconds: d, preferredTimescale: 600), CMTimeSubtract(vt.timeRange.end, st)) : .positiveInfinity)
let vo = AVAssetReaderVideoCompositionOutput(videoTracks: [vt], videoSettings: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_420YpCbCr8BiPlanarVideoRange]); vo.videoComposition = comp; r.add(vo)
let w = try AVAssetWriter(outputURL: out, fileType: .mp4); w.shouldOptimizeForNetworkUse = true
let vi = AVAssetWriterInput(mediaType: .video, outputSettings: [AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: W, AVVideoHeightKey: H, AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: Int(a[4])!, AVVideoMaxKeyFrameIntervalDurationKey: 2, AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel]]); w.add(vi)
var pairs: [(AVAssetWriterInput, AVAssetReaderOutput)] = [(vi, vo)]
if a[7] == "1", let at = s.tracks(withMediaType: .audio).first {
  let ao = AVAssetReaderTrackOutput(track: at, outputSettings: [AVFormatIDKey: kAudioFormatLinearPCM]); r.add(ao)
  let ai = AVAssetWriterInput(mediaType: .audio, outputSettings: [AVFormatIDKey: kAudioFormatMPEG4AAC, AVNumberOfChannelsKey: 2, AVSampleRateKey: 48000, AVEncoderBitRateKey: 160000]); w.add(ai); pairs.append((ai, ao)) }
r.startReading(); w.startWriting(); w.startSession(atSourceTime: st); let g = DispatchGroup()
for (n, (i, o)) in pairs.enumerated() { g.enter(); i.requestMediaDataWhenReady(on: DispatchQueue(label: "q\(n)")) { while i.isReadyForMoreMediaData { if let b = o.copyNextSampleBuffer() { i.append(b) } else { i.markAsFinished(); g.leave(); break } } } }
g.wait(); let f = DispatchSemaphore(value: 0); w.finishWriting { f.signal() }; f.wait()
if w.status != .completed || r.status == .failed { print("FAIL", a[1], w.error ?? "", r.error ?? ""); exit(1) }
