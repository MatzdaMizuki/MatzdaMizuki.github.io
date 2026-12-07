//Test

// Key Functionality of the first row sliders (Question 8):
// The 3 sliders at the top control the threshold values for the images in the 3rd row.
// For the first column, if the red elements are stronger than the threshold set by the slider, they appear white.
// The second column does the same for green, and the third column for blue.

// Key differences between the two slider rows (Question 11):
// First row sliders work on RGB channels (raw color intensity), while second row sliders work on HSV/LAB converted images (perceptual brightness/lightness).
// RGB sliders use the function thresholdRGBChannels with operations such as r > redThreshold ? 255 : 0.
// Color space sliders use the function thresholdColorConvertedImages. For example, HSV V-channel (brightness) uses val1 > threshold1 ? 255 : 0, whereas colorThresholdSlider2 uses LAB L-channel (lightness): val2 > threshold2 ? 255 : 0.

// Face Detection (Question 12):
// The face detection system uses new objectdetect.detector(w,h, scaleFactor, classifier)
// I use scaleFactor = 1.2 as a parameter control on how the Viola-Jones face detection algorithm searches for faces at different sizes.
// If the value is smaller, it is more accurate but slower. If the value is larger, it is faster but less accurate.
// The scale factor determines how much bigger each successive window gets. A factor of 1.2 means each detection window is 20% larger than the previous one, creating a good balance between finding faces of different sizes while maintaining reasonable performance.

// Keyboard Controls for Face Processing (Question 13):
// We have a global keyboard listener that monitors ALL keyboard presses on the webpage using window.addEventListener('keydown').
// We also have a space key handler, when SPACE key is pressed (event.code === 'Space'), it takes a snapshot of the webcam (takeSnapshot = true)
// Then we have the Number key Controls (0-4). 
// Press 0: Original face (no filter)
// Press 1: Grayscale face (black & white)
// Press 2: Blurred face (privacy mode - makes you unrecognizable)
// Press 3: Color-converted face (weird colors using HSV)
// Press 4: Pixelated face (like old video games)

// Extension (Movement Detection):
// We added a large LAB color space window on which we added real-time optical flow visualization using the flow.js library as learned in week 19.
// It calculates the movement vectors between consecutive frames using FlowCalculator, then draws pink arrows showing the direction and magnitude of movement.
// The arrows only appear when significant motion is detected (threshold > 2).