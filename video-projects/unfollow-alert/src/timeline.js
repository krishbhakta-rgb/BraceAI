// Single source of truth for timing (read by the page AND by scripts/mix.py via node).
// Reading-pace budget: ~0.17 s + 0.045 s/char per word, +0.55 s after . ? !
(function(root){
const TL = {
  total: 36.8,
  // flight start into scene k (k>=1); each flight lasts TR seconds
  TR: 0.8,
  FL: [null, 3.4, 7.8, 10.9, 23.6, 27.6],
  // text/beat cues (seconds)
  tickDrop: 0.35,
  line1: 0.5,          // "Someone just unfollowed you."
  who: 1.7,            // "Who?"
  wall: 4.3,           // "X won't tell you. So you guess."
  intro: 8.15,         // INTRODUCING
  title: 8.55,         // bell + Unfollow Alerts
  tag: 8.95,            // A CONCEPT FOR X
  tabs: 12.0,          // underline slides to Unfollows
  rowIn: 12.55,        // Maya row slides in
  headline: 13.0,      // "The second it happens."
  lift: 15.7,          // row lifts out into detail card
  chip1: 16.75, chip2: 18.5, chip3: 20.1,
  recap: 24.4,         // "Plus a weekly recap."
  why1: 28.5,          // "Not to chase anyone."
  why2: 30.1,          // "To learn what lands."
  endcard: 32.8,       // Unfollow Alerts / Would you turn it on?
};
TL.lines = [
  {start:TL.line1, end:3.3, text:'1,284 → 1,283 · Someone just unfollowed you. · Who?'},
  {start:TL.wall, end:7.7, text:"X won't tell you. So you guess."},
  {start:TL.intro, end:10.8, text:'INTRODUCING · Unfollow Alerts · A CONCEPT FOR X'},
  {start:TL.rowIn, end:15.6, text:'Maya Lin unfollowed you · The second it happens.'},
  {start:TL.chip1, end:23.5, text:'Followed you for 214 days · Unfollowed 2 minutes ago · Right after your post'},
  {start:TL.recap, end:27.5, text:'Plus a weekly recap. +42 / −3'},
  {start:TL.why1, end:TL.total, text:'Not to chase anyone. To learn what lands. · Would you turn it on?'},
];
root.TL = TL;
if (typeof module !== 'undefined') module.exports = TL;
})(typeof window !== 'undefined' ? window : globalThis);
