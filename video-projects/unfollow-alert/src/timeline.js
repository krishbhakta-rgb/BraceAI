// Single source of truth for timing (read by the page AND by scripts/mix.py via node).
// Reading-pace budget: ~0.17 s + 0.045 s/char per word, +0.55 s after . ? !
(function(root){
const TL = {
  total: 32.6,
  // flight start into scene k (k>=1); each flight lasts TR seconds
  TR: 0.8,
  FL: [null, 3.4, 7.0, 9.8, 21.4, 24.4],
  // text/beat cues (seconds)
  tickDrop: 0.35,
  line1: 0.5,          // "Someone just unfollowed you."
  who: 1.7,            // "Who?"
  wall: 4.3,           // "X won't tell you. So you guess."
  intro: 7.85,         // INTRODUCING
  title: 8.35,         // bell + Unfollow Alerts
  tag: 8.7,            // A CONCEPT FOR X
  tabs: 10.9,          // underline slides to Unfollows
  rowIn: 11.45,        // Maya row slides in
  headline: 11.9,      // "The second it happens."
  lift: 14.6,          // row lifts out into detail card
  chip1: 15.7, chip2: 17.4, chip3: 19.0,
  recap: 22.3,         // "Plus a weekly recap."
  why1: 25.3,          // "Not to chase anyone."
  why2: 26.9,          // "To learn what lands."
  endcard: 28.6,       // Unfollow Alerts / Would you turn it on?
};
TL.lines = [
  {start:TL.line1, end:3.3, text:'1,284 → 1,283 · Someone just unfollowed you. · Who?'},
  {start:TL.wall, end:6.9, text:"X won't tell you. So you guess."},
  {start:TL.intro, end:9.7, text:'INTRODUCING · Unfollow Alerts · A CONCEPT FOR X'},
  {start:TL.rowIn, end:14.5, text:'Maya Lin unfollowed you · The second it happens.'},
  {start:TL.chip1, end:21.3, text:'Followed you for 214 days · Unfollowed 2 minutes ago · Right after your post'},
  {start:TL.recap, end:24.3, text:'Plus a weekly recap. +42 / −3'},
  {start:TL.why1, end:TL.total, text:'Not to chase anyone. To learn what lands. · Would you turn it on?'},
];
root.TL = TL;
if (typeof module !== 'undefined') module.exports = TL;
})(typeof window !== 'undefined' ? window : globalThis);
