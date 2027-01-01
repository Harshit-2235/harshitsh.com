/* Makes the picture WhatsApp and Instagram show for a link to one film or album: its thumbnail, slightly darkened, with the name over it (name-over.png).
   Uses only what every Mac has. Run by build.js through osascript with a list of jobs: [[thumbnail, result], ...] */
ObjC.import('AppKit');
function run(a){const jobs=JSON.parse(ObjC.unwrap($.NSString.stringWithContentsOfFileEncodingError(a[0],4,null))),W=1200,H=630,over=$.NSImage.alloc.initWithContentsOfFile(a[1]);let n=0;
 for(const[from,out]of jobs){const im=$.NSImage.alloc.initWithContentsOfFile(from);if(im.isNil())throw Error('cannot read '+from);const r=im.representations.objectAtIndex(0),w=r.pixelsWide,h=r.pixelsHigh,z=Math.max(W/w,H/h),dw=w*z,dh=h*z;
  const b=$.NSBitmapImageRep.alloc.initWithBitmapDataPlanesPixelsWidePixelsHighBitsPerSampleSamplesPerPixelHasAlphaIsPlanarColorSpaceNameBytesPerRowBitsPerPixel(null,W,H,8,4,true,false,$.NSDeviceRGBColorSpace,0,0);
  $.NSGraphicsContext.saveGraphicsState;const c=$.NSGraphicsContext.graphicsContextWithBitmapImageRep(b);c.setImageInterpolation(3);$.NSGraphicsContext.setCurrentContext(c);
  /* a tall thumbnail is cut a little above its middle, where the faces are */
  im.drawInRectFromRectOperationFraction($.NSMakeRect((W-dw)/2,-(dh-H)*.6,dw,dh),$.NSZeroRect,2,1);over.drawInRectFromRectOperationFraction($.NSMakeRect(0,0,W,H),$.NSZeroRect,2,1);
  $.NSGraphicsContext.restoreGraphicsState;const d=b.representationUsingTypeProperties(3,$({NSImageCompressionFactor:.82}));if(!d.writeToFileAtomically(out,true))throw Error('cannot write '+out);n++}
 return n+''}
