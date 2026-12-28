# Webcam image processing (p5.js)

The final project of the University of London *Graphics Programming* module (CM2030).
A single web page that takes a webcam snapshot and shows it through a pipeline of image-processing stages in a 6x5 grid.
Try it at https://matzdamizuki.github.io/image-processing/ (allow camera access, press Space).
Demo video: https://youtu.be/JxhutHg8yEY

The web demo's layout was updated after submission: on-page instructions, each slider under its own panel with matching colours, and buttons for the face modes. The demo video shows the submitted layout, with captions and explanation panels added later.

## What it does
- **Grayscale** using the luminance formula, with a 20% brightness boost.
- **RGB channel separation** and **thresholding** of each channel with live sliders.
- **Colour-space conversion** to HSV and LAB (my own conversion functions), with thresholds on the V and L channels.
- **Face detection** (Viola-Jones), with keys 0-4 to show the face as original, grayscale, blurred, colour-converted or pixelated.
- **Extension:** a large LAB panel with real-time **optical-flow arrows** showing movement.

## What is provided and what is mine
| Part | Origin |
|---|---|
| `libraries/p5.min.js` | p5.js library |
| `libraries/objectdetect.js`, `objectdetect.frontalface.js` | Face-detection library and trained classifier, provided with the course |
| `libraries/flow.js` | Optical-flow code, based on https://github.com/anvaka/oflow and used as taught in the course |
| `sketch.js` | **Mine.** The pipeline, colour conversions, sliders, key handling and the LAB optical-flow extension |
| `main.js` | **Mine.** My written answers to the assignment questions (not loaded by the page) |

## What I learned
- How a pixel array works: per-pixel loops, channels, thresholds and why the results look as they do.
- Why colour spaces matter: RGB is raw intensity, while HSV and LAB separate brightness from colour and are better for thresholding.
- How a classical detector (Viola-Jones) trades speed against accuracy through its scale factor.
- Keeping a real-time sketch responsive (less frequent logging, processing only when needed).
