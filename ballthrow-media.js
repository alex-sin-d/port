// ballThrow photos and videos, shown in this order on the ballThrow page. With no lines, the page shows no gallery.
// The videos are vertical 9:16 and live on Cloudflare R2: link them here, never add video files to this repo.
//   file:    address of the video (.mp4, H.264) or path to a photo (.jpg)
//            replaced a video under the same name? raise its ?v= number, or browsers keep playing their saved copy
//   type:    'video' or 'image'
//   caption: one short line under it
//   thumb:   videos only, the picture that shows until the video plays (9:16, in assets/)
//   start:   videos only, the second it starts playing from on the page, matched to the thumbnail. Full screen starts at 0
//   alt:     photos only, what it shows, for screen readers
const R2 = 'https://pub-0a891d4948ba40c2919c836ce27a389b.r2.dev/';
export default [
  { file: R2 + 'ballthrow-repeat.mp4', type: 'video', thumb: 'assets/thumb-repeat.webp', caption: 'Getting used to controlling it from my laptop, testing stops and speed' },
  { file: R2 + 'ballthrow-build.mp4', type: 'video', thumb: 'assets/thumb-build.webp', start: 9.05, caption: 'Construction of the first bit of Proto 1' },
  { file: R2 + 'ballthrow-testing.mp4?v=2', type: 'video', thumb: 'assets/thumb-testing.webp', start: 10.2, caption: 'Trying to get more RPM out of my stepper motor' },
  { file: R2 + 'ballthrow-code.mp4', type: 'video', thumb: 'assets/thumb-code.webp', start: 6.42, caption: 'One of many software days spent on this' },
];
