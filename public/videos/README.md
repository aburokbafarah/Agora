# Background video files

Homepage hero:

- `hero-background.mp4`: the background video. It plays muted and loops continuously.
- `hero-poster.jpg`: the image shown while the video loads, and shown instead of the video for visitors who prefer reduced motion.

Get Started panel (loaded only when the panel is opened):

- `get-started-trees.mp4`: the panel's looping background video (moving trees).
- `get-started-trees-poster.jpg`: its first frame, shown while it loads and instead of the video for reduced motion.

Keep the video small so the page loads quickly: H.264 MP4 with no audio track, 1920px wide or less, ideally under 10 MB. For example:

    ffmpeg -i source.mp4 -an -vf scale=1920:-2 -c:v libx264 -crf 20 -pix_fmt yuv420p -movflags +faststart hero-background.mp4
