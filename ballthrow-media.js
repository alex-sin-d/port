// ballThrow photos and videos, shown in this order on the ballThrow page. With no lines, the page shows no gallery.
// The videos are vertical 9:16 and live on Cloudflare R2: link them here, never add video files to this repo.
//   file:    address of the video (.mp4, H.264) or path to a photo (.jpg)
//   type:    'video' or 'image'
//   caption: one short line under it
//   alt:     photos only, what it shows, for screen readers
const R2 = 'https://pub-0a891d4948ba40c2919c836ce27a389b.r2.dev/';
export default [
  { file: R2 + 'ballthrow-repeat.mp4', type: 'video', caption: 'Getting used to controlling it from my laptop, testing stops and speed' },
  { file: R2 + 'ballthrow-build.mp4', type: 'video', caption: 'Construction of the first bit of Proto 1' },
  { file: R2 + 'ballthrow-testing.mp4', type: 'video', caption: 'Trying to get more RPM out of my stepper motor' },
  { file: R2 + 'ballthrow-code.mp4', type: 'video', caption: 'One of many software days spent on this' },
];
