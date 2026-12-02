# Homepage hero files

- `hero-background.mp4`: the background video. It plays muted and loops continuously.
- `hero-poster.jpg`: the image shown while the video loads, and shown instead of the video for visitors who prefer reduced motion.

Keep the video small so the page loads quickly: H.264 MP4 with no audio track, 1920px wide or less, ideally under 10 MB. For example:

    ffmpeg -i source.mp4 -an -vf scale=1920:-2 -c:v libx264 -crf 20 -pix_fmt yuv420p -movflags +faststart hero-background.mp4
