# Homepage hero files

Put these two files in this folder:

- `hero.mp4`: the background video. It plays muted.
- `hero-poster.jpg`: the image shown while the video loads, and shown instead of the video for visitors who prefer reduced motion.

The video plays once, then repeats its final 2 seconds. For a smooth jump back, it needs a keyframe exactly 2 seconds before the end. For a 5-second video:

    ffmpeg -i source.mp4 -an -c:v libx264 -crf 20 -pix_fmt yuv420p -force_key_frames 0,3 -movflags +faststart hero.mp4

Keep the video small so the page loads quickly: H.264 MP4 with no audio track, 1920px wide or less, ideally under 10 MB.
