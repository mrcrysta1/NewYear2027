HOW TO ADD YOUR OWN SONG
========================

The site plays a built-in festive tune automatically. To use a real song
instead, drop an audio file in THIS folder named exactly:

    song.mp3

Then commit and push. The site detects it and plays it (looped) when the
gift is opened, in place of the built-in music. No code changes needed.

Supported: song.mp3 (MP3 is the most compatible across phones).
If you prefer another format, rename the file to song.mp3 anyway, or ask
to change the filename in js/app.js (const MUSIC_FILE).

IMPORTANT — use music you are allowed to use
--------------------------------------------
Only add a song you own or that is licensed for this use. Do NOT upload a
copyrighted Bollywood / commercial chart song to this public repository.

Free, legal festive music you can download and rename to song.mp3:
  - Pixabay Music        https://pixabay.com/music/   (free, no attribution)
  - YouTube Audio Library  (in YouTube Studio, free tracks)
  - Free Music Archive   https://freemusicarchive.org/
  - Incompetech          https://incompetech.com/     (attribution)

Tip: keep the file small (ideally under ~3-4 MB) so it loads fast on phones.


COUPLES GARDEN PAGE (garden.html)
=================================
The garden page hangs photos in the flowers. To use your own couple photos,
add these files in THIS folder (any you skip show a flower instead):

    ali.jpeg   (already here — first frame)
    photo-2.jpg
    photo-3.jpg
    photo-4.jpg
    photo-5.jpg

Personalise the names in the link:
    garden.html?a=Ali%20Hassan&b=Ayesha
('a' is the first name, 'b' is the second; 'to=' also works for the second.)
