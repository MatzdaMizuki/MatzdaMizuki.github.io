// Canvas and detection setup constants
var w = 160,    // Width of each individual image panel
    h = 120;    // Height of each individual image panel
var detector;   // Face detection object
var classifier = objectdetect.frontalface;  // Face detection classifier
var img;        // Temporary image variable
var faces;      // Array to store detected face coordinates

// Grid layout configuration for organized image display
var gridCols = 6; // Total columns: A, B, C (original) + D, E, F (extension)
var gridRows = 5; // Total rows: 1-5 for different processing stages
var canvasWidth = w * gridCols;   // Total canvas width (960px)
var canvasHeight = h * gridRows;  // Total canvas height (600px)

// Core image processing variables - each represents a different processing stage
var webcamImg;              // Original webcam capture
var grayscaleImg;           // Task 4: Grayscale conversion with 20% brightness increase
var redChannelImg, greenChannelImg, blueChannelImg;     // Task 6: RGB channel separation
var thresholdRedImg, thresholdGreenImg, thresholdBlueImg;  // Task 7: RGB threshold processing
var colorConvertedImg1, colorConvertedImg2;           // Task 9: Color space conversions (HSV and LAB)
var thresholdColorImg1, thresholdColorImg2;         // Task 10: Color space threshold processing
var faceDetectedImg;                                // Face detection with bounding boxes

// Extension: Large LAB window variables for enhance flow analysis (occupies D1-F3 grid area)
var bigLABImg;          // Large LAB color space image (3x enlarged)
var labGrayscaleImg;    // LAB converted to grayscale for better contrast with pink arrows

// Optical flow variables for real-time movement detection using flow.js library
var flow;           // FlowCalculator object for computing optical flow
var previousPixels; // Previous frame for flow calculation
var flowStep = 16;   // Step size for flow calculation (affects performance vs accuracy)

// Interactive control sliders for real-time threshold adjustment
var redThresholdSlider, greenThresholdSlider, blueThresholdSlider;     // RGB threshold controls
var colorThresholdSlider1, colorThresholdSlider2;                     // Color space threshold controls

// Application state variables
var takeSnapshot = false;  // Flag to trigger image processing and display

// Step 13: Advanced face processing modes with keyboard controls
var faceProcessingMode = 0; // 0=original, 1=grayscale, 2=blur, 3=color converted, 4=pixelated
var processedFaceImg;       // Processed face image based on selected mode

////////////////////////////////////////////////////////////////
// SETUP FUNCTION - Initialize application, canvas, camera, and UI elements
////////////////////////////////////////////////////////////////
function setup() {
  console.log("Setup function started - Initializing face detection application");
  
  // Create main canvas with calculated dimensions to fit all image panels
  createCanvas(canvasWidth, canvasHeight);
  pixelDensity(1);  // Ensure consistent pixel handling across devices
  
  // Configure canvas context for optimal performance with frequent pixel operations
  let canvas = document.querySelector('canvas');
  if (canvas) {
    let ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.willReadFrequently = true;
    }
  }
  
  // Initialize video capture from webcam
  capture = createCapture(VIDEO);
  capture.size(w, h);    // Set capture size to match our processing dimensions
  capture.hide();        // Hide the default video element (we'll draw it manually)

  // Initialize face detection system
  // Scale Factor Explanation: 1.2 means the detection window increases by 20% at each scale level
  var scaleFactor = 1.2;  // 20% size increase per scale level (good balance of speed vs accuracy)
  detector = new objectdetect.detector(w, h, scaleFactor, classifier);
  faceImg = createImage(w, h);  // Temporary image for face detection processing
  
  console.log("Canvas created, size: " + canvasWidth + "x" + canvasHeight);
  
  // Initialize all image processing buffers
  // Each image represents a different stage in our processing pipeline
  webcamImg = createImage(w, h);           // Original webcam feed
  grayscaleImg = createImage(w, h);        // Task 4: Grayscale + brightness
  redChannelImg = createImage(w, h);       // Task 6: Red channel isolation
  greenChannelImg = createImage(w, h);     // Task 6: Green channel isolation
  blueChannelImg = createImage(w, h);      // Task 6: Blue channel isolation
  thresholdRedImg = createImage(w, h);     // Task 7: Red threshold result
  thresholdGreenImg = createImage(w, h);   // Task 7: Green threshold result
  thresholdBlueImg = createImage(w, h);    // Task 7: Blue threshold result
  colorConvertedImg1 = createImage(w, h);  // Task 9: HSV color space
  colorConvertedImg2 = createImage(w, h);  // Task 9: LAB color space
  thresholdColorImg1 = createImage(w, h);  // Task 10: HSV threshold result
  thresholdColorImg2 = createImage(w, h);  // Task 10: LAB threshold result
  faceDetectedImg = createImage(w, h);     // Face detection with bounding boxes
  processedFaceImg = createImage(w, h);    // Step 13: Advanced face processing
  
  // Extension: Initialize large LAB window (3x3 size for detailed analysis)
  bigLABImg = createImage(w * 3, h * 3);         // Large LAB color image
  labGrayscaleImg = createImage(w * 3, h * 3);   // Large grayscale LAB for flow analysis
  
  // Initialize optical flow system using professor's technique from flow.js
  flow = new FlowCalculator(flowStep);  // Create flow calculator with step size
  previousPixels = null;                // Will store previous frame for comparison
  
  console.log("All image buffers created successfully");
  
  // Create interactive sliders for real-time threshold adjustment
  // These sliders allow users to dynamically change processing parameters
  
  // RGB threshold sliders (control row 3: A3-C3 threshold processing)
  redThresholdSlider = createSlider(0, 255, 128);     // Red channel threshold
  redThresholdSlider.position(10, canvasHeight + 10);
  redThresholdSlider.style('width', '150px');
  
  greenThresholdSlider = createSlider(0, 255, 128);   // Green channel threshold
  greenThresholdSlider.position(w + 10, canvasHeight + 10);
  greenThresholdSlider.style('width', '150px');
  
  blueThresholdSlider = createSlider(0, 255, 128);    // Blue channel threshold
  blueThresholdSlider.position(w*2 + 10, canvasHeight + 10);
  blueThresholdSlider.style('width', '150px');
  
  // Color space threshold sliders (control row 5: B5-C5 threshold processing)
  colorThresholdSlider1 = createSlider(0, 255, 128);  // HSV V-channel threshold
  colorThresholdSlider1.position(w + 10, canvasHeight + 50);
  colorThresholdSlider1.style('width', '150px');
  
  colorThresholdSlider2 = createSlider(0, 255, 128);  // LAB L-channel threshold
  colorThresholdSlider2.position(w*2 + 10, canvasHeight + 50);
  colorThresholdSlider2.style('width', '150px');
  
  console.log("Interactive sliders created successfully");
  
  // Log initial slider values for debugging
  console.log("Initial slider values:");
  console.log("Red threshold:", redThresholdSlider.value());
  console.log("Green threshold:", greenThresholdSlider.value());
  console.log("Blue threshold:", blueThresholdSlider.value());
  console.log("HSV threshold:", colorThresholdSlider1.value());
  console.log("LAB threshold:", colorThresholdSlider2.value());
  
  console.log("Setup completed successfully - Application ready!");
}
///////////////////////////////////////////////////////////////
// MAIN DRAW LOOP - Executed continuously to update the application
///////////////////////////////////////////////////////////////
function draw() {
    background(50);  // Dark background for better contrast with processed images
    
    // Reduced logging frequency for better performance
    if (frameCount % 300 === 0) { // Log every 5 seconds instead of every second
        console.log("Application status - Frame:", frameCount, "Snapshot active:", takeSnapshot);
    }
    
    // MAIN PROCESSING PIPELINE - Only execute when snapshot is triggered
    if (takeSnapshot && capture.width > 0 && capture.height > 0) {
        processImages();  // Execute all image processing tasks
    }
    
    // REAL-TIME UPDATES - Update threshold images based on slider values
    // This allows users to see threshold changes immediately without retaking snapshot
    updateThresholdImages();
    
    // FACE DETECTION - Perform face detection (runs before other processing)
    // This must run first as face processing depends on detected face coordinates
    performFaceDetection();
    
    // ADVANCED FACE PROCESSING - Apply selected processing mode to detected faces
    // Step 13: Process faces based on keyboard-selected mode (0-4)
    if (takeSnapshot && faces && faces.length > 0) {
        processFaceImage();
    }
    
    // LIVE CAMERA DISPLAY - Always show live webcam feed in top-left (A1)
    image(capture, 0, 0, w, h);
    
    // UI ELEMENTS - Draw informational labels and grid references
    drawGridLabels();
    
    // PROCESSED IMAGE DISPLAY - Show all processed images when snapshot is active
    if (takeSnapshot) {
        displayProcessedImages();
    }
}

///////////////////////////////////////////////////////////////
// IMAGE PROCESSING PIPELINE - Execute all core processing tasks
///////////////////////////////////////////////////////////////
function processImages() {
    // Copy current webcam frame to our processing buffer
    webcamImg.copy(capture, 0, 0, capture.width, capture.height, 0, 0, w, h);
    
    // Task 4: Convert to grayscale and increase brightness by 20%
    convertToGrayscaleWithBrightness();
    
    // Task 6: Separate RGB channels into individual images
    separateRGBChannels();
    
    // Task 9: Convert to different color spaces (HSV and LAB)
    performColorSpaceConversion();
    
    // Extension: Process large LAB window for flow analysis
    processBigLABWindow();
}

///////////////////////////////////////////////////////////////
// REAL-TIME THRESHOLD UPDATES - Update threshold images based on slider values
///////////////////////////////////////////////////////////////
function updateThresholdImages() {
    // Only update if we have a snapshot to work with
    if (takeSnapshot) {
        // Task 7: Apply RGB channel thresholds using current slider values
        thresholdRGBChannels();
        
        // Task 10: Apply color space thresholds using current slider values
        thresholdColorConvertedImages();
    }
}

///////////////////////////////////////////////////////////////
// TASK 4: GRAYSCALE CONVERSION WITH BRIGHTNESS ENHANCEMENT
// Converts webcam image to grayscale using luminance formula and increases brightness by 20%
///////////////////////////////////////////////////////////////

function convertToGrayscaleWithBrightness() {
    webcamImg.loadPixels();   // Load source image pixel data
    grayscaleImg.loadPixels(); // Load destination image pixel data
    
    // Process each pixel (iterate by 4 since each pixel has RGBA components)
    for (let i = 0; i < webcamImg.pixels.length; i += 4) {
        let r = webcamImg.pixels[i];     // Red component
        let g = webcamImg.pixels[i + 1]; // Green component  
        let b = webcamImg.pixels[i + 2]; // Blue component
        
        // Convert to grayscale using luminance formula (accounts for human eye sensitivity)
        // This formula gives more weight to green (87%) than red (30%) or blue (11%)
        let gray = 0.299 * r + 0.587 * g + 0.114 * b;
        
        // Task 5: Increase brightness by 20% while preventing overflow
        gray = gray * 1.2;
        gray = constrain(gray, 0, 255);  // Ensure value stays within valid range
        
        // Set all RGB components to the same gray value (creates grayscale)
        grayscaleImg.pixels[i] = gray;     // Red = gray
        grayscaleImg.pixels[i + 1] = gray; // Green = gray
        grayscaleImg.pixels[i + 2] = gray; // Blue = gray
        grayscaleImg.pixels[i + 3] = 255;  // Alpha = fully opaque
    }
    
    grayscaleImg.updatePixels(); // Apply changes to the image
}

///////////////////////////////////////////////////////////////
// TASK 6: RGB CHANNEL SEPARATION
// Creates three separate images showing only red, green, or blue channels
///////////////////////////////////////////////////////////////
function separateRGBChannels() {
    webcamImg.loadPixels();      // Load source image
    redChannelImg.loadPixels();   // Load red channel destination
    greenChannelImg.loadPixels(); // Load green channel destination
    blueChannelImg.loadPixels();  // Load blue channel destination
    
    for (let i = 0; i < webcamImg.pixels.length; i += 4) {
        let r = webcamImg.pixels[i];     // Original red value
        let g = webcamImg.pixels[i + 1]; // Original green value
        let b = webcamImg.pixels[i + 2]; // Original blue value
        
        // Red channel image: Show only red, set green and blue to 0
        redChannelImg.pixels[i] = r;
        redChannelImg.pixels[i + 1] = 0;
        redChannelImg.pixels[i + 2] = 0;
        redChannelImg.pixels[i + 3] = 255;
        
        // Green channel image: Show only green, set red and blue to 0
        greenChannelImg.pixels[i] = 0;
        greenChannelImg.pixels[i + 1] = g;
        greenChannelImg.pixels[i + 2] = 0;
        greenChannelImg.pixels[i + 3] = 255;
        
        // Blue channel image: Show only blue, set red and green to 0
        blueChannelImg.pixels[i] = 0;
        blueChannelImg.pixels[i + 1] = 0;
        blueChannelImg.pixels[i + 2] = b;
        blueChannelImg.pixels[i + 3] = 255;
    }
    
    // Apply all changes
    redChannelImg.updatePixels();
    greenChannelImg.updatePixels();
    blueChannelImg.updatePixels();
}

///////////////////////////////////////////////////////////////
// TASK 7: RGB THRESHOLD PROCESSING
// Applies binary threshold to each RGB channel based on slider values
// Pixels above threshold become white (255), below threshold become black (0)
///////////////////////////////////////////////////////////////
function thresholdRGBChannels() {
    // Get current threshold values from sliders
    let redThreshold = redThresholdSlider.value();
    let greenThreshold = greenThresholdSlider.value();
    let blueThreshold = blueThresholdSlider.value();
    
    webcamImg.loadPixels();           // Load source image
    thresholdRedImg.loadPixels();     // Load red threshold destination
    thresholdGreenImg.loadPixels();   // Load green threshold destination
    thresholdBlueImg.loadPixels();    // Load blue threshold destination
    
    for (let i = 0; i < webcamImg.pixels.length; i += 4) {
        let r = webcamImg.pixels[i];     // Red channel value
        let g = webcamImg.pixels[i + 1]; // Green channel value
        let b = webcamImg.pixels[i + 2]; // Blue channel value
        
        // Red channel threshold: Binary decision based on red intensity
        let threshR = r > redThreshold ? 255 : 0;
        thresholdRedImg.pixels[i] = threshR;
        thresholdRedImg.pixels[i + 1] = threshR;
        thresholdRedImg.pixels[i + 2] = threshR;
        thresholdRedImg.pixels[i + 3] = 255;
        
        // Green channel threshold: Binary decision based on green intensity
        let threshG = g > greenThreshold ? 255 : 0;
        thresholdGreenImg.pixels[i] = threshG;
        thresholdGreenImg.pixels[i + 1] = threshG;
        thresholdGreenImg.pixels[i + 2] = threshG;
        thresholdGreenImg.pixels[i + 3] = 255;
        
        // Blue channel threshold: Binary decision based on blue intensity
        let threshB = b > blueThreshold ? 255 : 0;
        thresholdBlueImg.pixels[i] = threshB;
        thresholdBlueImg.pixels[i + 1] = threshB;
        thresholdBlueImg.pixels[i + 2] = threshB;
        thresholdBlueImg.pixels[i + 3] = 255;
    }
    
    // Apply all threshold results
    thresholdRedImg.updatePixels();
    thresholdGreenImg.updatePixels();
    thresholdBlueImg.updatePixels();
}

///////////////////////////////////////////////////////////////
// TASK 9: COLOR SPACE CONVERSION
// Converts RGB images to HSV and LAB color spaces for advanced analysis
// HSV: Hue-Saturation-Value (intuitive for color selection)
// LAB: Lightness-A-B (perceptually uniform color space)
///////////////////////////////////////////////////////////////
function performColorSpaceConversion() {
    webcamImg.loadPixels();            // Load source image
    colorConvertedImg1.loadPixels();   // Load HSV destination
    colorConvertedImg2.loadPixels();   // Load LAB destination
    
    for (let i = 0; i < webcamImg.pixels.length; i += 4) {
        // Normalize RGB values to 0-1 range for color space calculations
        let r = webcamImg.pixels[i] / 255.0;
        let g = webcamImg.pixels[i + 1] / 255.0;
        let b = webcamImg.pixels[i + 2] / 255.0;
        
        // Color space conversion 1: RGB to HSV
        let hsv = rgbToHsv(r, g, b);
        colorConvertedImg1.pixels[i] = hsv.h * 255;     // Hue (0-360° mapped to 0-255)
        colorConvertedImg1.pixels[i + 1] = hsv.s * 255; // Saturation (0-1 mapped to 0-255)
        colorConvertedImg1.pixels[i + 2] = hsv.v * 255; // Value/Brightness (0-1 mapped to 0-255)
        colorConvertedImg1.pixels[i + 3] = 255;
        
        // Color space conversion 2: RGB to LAB (simplified LAB conversion)
        let lab = rgbToLab(r, g, b);
        colorConvertedImg2.pixels[i] = constrain(lab.l * 2.55, 0, 255);           // L: Lightness
        colorConvertedImg2.pixels[i + 1] = constrain((lab.a + 128) * 1.0, 0, 255); // A: Green-Red axis
        colorConvertedImg2.pixels[i + 2] = constrain((lab.b + 128) * 1.0, 0, 255); // B: Blue-Yellow axis
        colorConvertedImg2.pixels[i + 3] = 255;
    }
    
    colorConvertedImg1.updatePixels();
    colorConvertedImg2.updatePixels();
}

///////////////////////////////////////////////////////////////
// TASK 10: COLOR SPACE THRESHOLD PROCESSING  
// Applies thresholds to converted color space images based on specific channels
// HSV: Uses V-channel (brightness) for thresholding
// LAB: Uses L-channel (lightness) for thresholding
///////////////////////////////////////////////////////////////
function thresholdColorConvertedImages() {
    let threshold1 = colorThresholdSlider1.value(); // HSV V-channel threshold
    let threshold2 = colorThresholdSlider2.value(); // LAB L-channel threshold
    
    colorConvertedImg1.loadPixels();    // HSV source
    colorConvertedImg2.loadPixels();    // LAB source
    thresholdColorImg1.loadPixels();    // HSV threshold result
    thresholdColorImg2.loadPixels();    // LAB threshold result
    
    for (let i = 0; i < colorConvertedImg1.pixels.length; i += 4) {
        // HSV threshold: Use V-channel (brightness) for binary decision
        let val1 = colorConvertedImg1.pixels[i + 2]; // V-channel is stored in blue component
        let thresh1 = val1 > threshold1 ? 255 : 0;
        thresholdColorImg1.pixels[i] = thresh1;
        thresholdColorImg1.pixels[i + 1] = thresh1;
        thresholdColorImg1.pixels[i + 2] = thresh1;
        thresholdColorImg1.pixels[i + 3] = 255;
        
        // LAB threshold: Use L-channel (lightness) for binary decision
        let val2 = colorConvertedImg2.pixels[i]; // L-channel is stored in red component
        let thresh2 = val2 > threshold2 ? 255 : 0;
        thresholdColorImg2.pixels[i] = thresh2;
        thresholdColorImg2.pixels[i + 1] = thresh2;
        thresholdColorImg2.pixels[i + 2] = thresh2;
        thresholdColorImg2.pixels[i + 3] = 255;
    }
    
    thresholdColorImg1.updatePixels();
    thresholdColorImg2.updatePixels();
}

///////////////////////////////////////////////////////////////
// EXTENSION: LARGE LAB WINDOW WITH FLOW ANALYSIS
// Creates a 3x enlarged LAB color space window for detailed flow analysis
// Positioned in grid area D1-F3 (columns D, E, F, rows 1, 2, 3)
///////////////////////////////////////////////////////////////
function processBigLABWindow() {
    webcamImg.loadPixels();        // Source webcam image
    bigLABImg.loadPixels();        // Large LAB color image
    labGrayscaleImg.loadPixels();  // Large grayscale LAB image
    
    // Scale webcam image to 3x3 size and convert to LAB color space
    // Optimized: Process every 2nd pixel for better performance
    for (let y = 0; y < h * 3; y += 2) {
        for (let x = 0; x < w * 3; x += 2) {
            // Map from enlarged coordinates back to original image coordinates
            let srcX = Math.floor((x / 3.0) % w);
            let srcY = Math.floor((y / 3.0) % h);
            let srcIndex = (srcY * w + srcX) * 4;
            
            // Get RGB values and normalize for color space conversion
            let r = webcamImg.pixels[srcIndex] / 255.0;
            let g = webcamImg.pixels[srcIndex + 1] / 255.0;
            let b = webcamImg.pixels[srcIndex + 2] / 255.0;
            
            // Convert to LAB color space
            let lab = rgbToLab(r, g, b);
            
            // Store LAB values in big LAB image (same as C4 but enlarged)
            let labL = constrain(lab.l * 2.55, 0, 255);
            let labA = constrain((lab.a + 128) * 1.0, 0, 255);
            let labB = constrain((lab.b + 128) * 1.0, 0, 255);
            
            // Convert LAB L-channel to enhanced grayscale
            let grayValue = enhanceContrast(labL);
            
            // Fill 2x2 block for performance (spread single calculation to multiple pixels)
            for (let dy = 0; dy < 2 && y + dy < h * 3; dy++) {
                for (let dx = 0; dx < 2 && x + dx < w * 3; dx++) {
                    let dstIndex = ((y + dy) * w * 3 + (x + dx)) * 4;
                    
                    // Store LAB values
                    bigLABImg.pixels[dstIndex] = labL;
                    bigLABImg.pixels[dstIndex + 1] = labA;
                    bigLABImg.pixels[dstIndex + 2] = labB;
                    bigLABImg.pixels[dstIndex + 3] = 255;
                    
                    // Store enhanced grayscale
                    labGrayscaleImg.pixels[dstIndex] = grayValue;
                    labGrayscaleImg.pixels[dstIndex + 1] = grayValue;
                    labGrayscaleImg.pixels[dstIndex + 2] = grayValue;
                    labGrayscaleImg.pixels[dstIndex + 3] = 255;
                }
            }
        }
    }
    
    bigLABImg.updatePixels();
    labGrayscaleImg.updatePixels();
}

///////////////////////////////////////////////////////////////
// CONTRAST ENHANCEMENT FOR FLOW ANALYSIS
// Applies S-curve contrast enhancement
///////////////////////////////////////////////////////////////
function enhanceContrast(grayValue) {
    // Simple contrast enhancement
    // Adjusts midtones while preserving highlights and shadows
    let normalized = grayValue / 255.0;
    
    // Apply S-curve for contrast enhancement (gamma correction + scaling)
    let enhanced = Math.pow(normalized, 0.8) * 1.2;
    enhanced = constrain(enhanced * 255, 0, 255);
    
    return enhanced;
}

///////////////////////////////////////////////////////////////
// EXTENSION: OPTICAL FLOW MOVEMENT VISUALIZATION
// Uses flow.js library to detect and visualize movement with directional arrows
// Based on professor's technique from Week 19 course materials
///////////////////////////////////////////////////////////////
function drawMovementArrows() {
    // Only process optical flow when snapshot is active and webcam is ready
    if (!takeSnapshot || !webcamImg) return;
    
    // Optimize: Only calculate flow every 3rd frame for better performance
    if (frameCount % 3 !== 0) return;
    
    // Load current frame pixels for optical flow calculation
    webcamImg.loadPixels();
    
    if (webcamImg.pixels.length > 0) {
        if (previousPixels) {
            // Load previous frame for comparison
            previousPixels.loadPixels();
            
            // Calculate optical flow using professor's method from flow.js
            // This computes movement vectors between consecutive frames
            flow.calculate(previousPixels.pixels, webcamImg.pixels, w, h);
        } else {
            // Initialize previous pixels buffer on first run
            previousPixels = createImage(w, h);
        }
        
        // Store current frame as previous for next calculation
        previousPixels.copy(webcamImg, 0, 0, w, h, 0, 0, w, h);
        
        // Draw optical flow arrows on the large LAB window (D1-F3 area)
        let startX = w * 3; // D column starting position
        let startY = 0;     // Row 1 starting position
        let windowW = w * 3; // 3 columns wide (D, E, F)
        let windowH = h * 3; // 3 rows high (1, 2, 3)
        let threshold = 3;   // Increased threshold to show only significant movement
        
        // Check if flow calculation was successful and has valid data
        if (flow.flow && flow.flow.u != 0 && flow.flow.v != 0) {
            strokeWeight(3); // Increased thickness from 1 to 3 for better visibility
            
            // Iterate through all flow zones (movement detection points)
            for (let i = 0; i < flow.flow.zones.length; i++) {
                let zone = flow.flow.zones[i];
                
                // Only draw arrows for significant movement (above threshold)
                if (Math.abs(zone.u) > threshold || Math.abs(zone.v) > threshold) {
                    // Scale coordinates from small webcam size to large window
                    let bigX = startX + (zone.x / w) * windowW;
                    let bigY = startY + (zone.y / h) * windowH;
                    let endX = bigX + zone.u * 5; // Increased multiplier from 3 to 5 for longer arrows
                    let endY = bigY + zone.v * 5;
                    
                    // Draw movement arrow in bright magenta for maximum contrast
                    stroke(255, 0, 255, 255); // Changed to bright magenta, full opacity
                    line(bigX, bigY, endX, endY);
                    
                    // Draw arrow head for clear direction indication - much larger
                    let angle = Math.atan2(zone.v, zone.u);
                    let headSize = 8; // Increased from 4 to 8 for larger arrow heads
                    
                    // Draw thicker arrow head lines
                    strokeWeight(2);
                    line(endX, endY, 
                         endX - headSize * Math.cos(angle - Math.PI/6), 
                         endY - headSize * Math.sin(angle - Math.PI/6));
                    line(endX, endY, 
                         endX - headSize * Math.cos(angle + Math.PI/6), 
                         endY - headSize * Math.sin(angle + Math.PI/6));
                    
                    // Add a bright dot at the start point for better visibility
                    strokeWeight(1);
                    fill(255, 255, 0); // Bright yellow dot
                    circle(bigX, bigY, 4);
                    noFill();
                    
                    // Reset stroke weight for next arrow
                    strokeWeight(3);
                }
            }
        }
    }
}

function performFaceDetection() {
    if (takeSnapshot) {
        faceDetectedImg.copy(webcamImg, 0, 0, w, h, 0, 0, w, h);
        faces = detector.detect(faceDetectedImg.canvas);
        
        faceDetectedImg.loadPixels();
        
        // Draw face detection boxes
        for (var i = 0; i < faces.length; i++) {
            var face = faces[i];
            if (face[4] > 1) {
                // Draw box around detected face
                strokeWeight(2);
                stroke(255, 0, 0);
                noFill();
                rect(face[0], face[1], face[2], face[3]);
            }
        }
        
        faceDetectedImg.updatePixels();
    }
}

function displayProcessedImages() {
    // Row 1 (A1-C1)
    image(webcamImg, 0, 0, w, h); // A1 - Webcam image
    image(grayscaleImg, w, 0, w, h); // B1 - Grayscale + brightness increase
    // C1 is empty
    
    // Row 2 (A2-C2) - RGB channel separation
    image(redChannelImg, 0, h, w, h); // A2 - Red channel
    image(greenChannelImg, w, h, w, h); // B2 - Green channel
    image(blueChannelImg, w*2, h, w, h); // C2 - Blue channel
    
    // Row 3 (A3-C3) - RGB threshold processing
    image(thresholdRedImg, 0, h*2, w, h); // A3 - Red threshold
    image(thresholdGreenImg, w, h*2, w, h); // B3 - Green threshold
    image(thresholdBlueImg, w*2, h*2, w, h); // C3 - Blue threshold
    
    // Row 4 (A4-C4) - Webcam redisplay and color space conversion
    image(webcamImg, 0, h*3, w, h); // A4 - Webcam image (redisplay)
    image(colorConvertedImg1, w, h*3, w, h); // B4 - HSV color space
    image(colorConvertedImg2, w*2, h*3, w, h); // C4 - LAB color space
    
    // Row 5 (A5-C5) - Face detection and color space threshold processing
    if (faceProcessingMode > 0 && processedFaceImg) {
        image(processedFaceImg, 0, h*4, w, h); // A5 - Processed face image
    } else {
        image(faceDetectedImg, 0, h*4, w, h); // A5 - Face detection
    }
    image(thresholdColorImg1, w, h*4, w, h); // B5 - HSV threshold
    image(thresholdColorImg2, w*2, h*4, w, h); // C5 - LAB threshold
    
    // Extension: Big LAB Window (D1-F3) - 3x3 area for flow analysis
    image(labGrayscaleImg, w*3, 0, w*3, h*3); // D1-F3 - Large LAB grayscale for flow analysis
    
    // Draw movement arrows on top of the big LAB window
    drawMovementArrows();
}

function drawGridLabels() {
    fill(255);
    textSize(10);
    
    // Row 1 labels (A1-C1)
    text("A1: Webcam", 5, 15);
    text("B1: Grayscale+20%", w + 5, 15);
    text("C1: Empty", w*2 + 5, 15);
    
    // Row 2 labels (A2-C2)
    text("A2: Red Channel", 5, h + 15);
    text("B2: Green Channel", w + 5, h + 15);
    text("C2: Blue Channel", w*2 + 5, h + 15);
    
    // Row 3 labels (A3-C3)
    text("A3: Red Threshold", 5, h*2 + 15);
    text("B3: Green Threshold", w + 5, h*2 + 15);
    text("C3: Blue Threshold", w*2 + 5, h*2 + 15);
    
    // Row 4 labels (A4-C4)
    text("A4: Webcam", 5, h*3 + 15);
    text("B4: HSV Color Space", w + 5, h*3 + 15);
    text("C4: LAB Color Space", w*2 + 5, h*3 + 15);
    
    // Row 5 labels (A5-C5)
    let faceLabel = "A5: Face Detection";
    switch(faceProcessingMode) {
        case 1: faceLabel = "A5: Grayscale Face"; break;
        case 2: faceLabel = "A5: Blurred Face"; break;
        case 3: faceLabel = "A5: Color Conv Face"; break;
        case 4: faceLabel = "A5: Pixelated Face"; break;
    }
    text(faceLabel, 5, h*4 + 15);
    text("B5: HSV Threshold", w + 5, h*4 + 15);
    text("C5: LAB Threshold", w*2 + 5, h*4 + 15);
    
    // Extension labels for D-F columns
    fill(255, 20, 147); // Dark pink for extension labels
    text("D1-F3: LAB + Optical Flow", w*3 + w*1.5, 15);
    text("Grayscale LAB with Movement Arrows", w*3 + w*1.5, 35);
    
    // Operation instructions (always displayed)
    fill(255, 255, 255); // White color
    textSize(12);
    text("Press SPACE or 'S' key, or CLICK to take snapshot", 10, canvasHeight + 90);
    text("Snapshot taken: " + takeSnapshot, 10, canvasHeight + 110);
    text("Face Processing: Press 0=Original, 1=Grayscale, 2=Blur, 3=Color, 4=Pixelated", 10, canvasHeight + 125);
    
    // Color space explanation
    fill(200, 255, 200); // Light green
    textSize(10);
    text("■ Color space conversion explanation:", 10, canvasHeight + 145);
    text("  HSV: Represents color using Hue, Saturation, Value", 10, canvasHeight + 160);
    text("  LAB: Color representation closer to human vision. Strong against lighting changes", 10, canvasHeight + 175);
    text("■ Threshold processing: Converts pixels larger than set value to white (255), smaller to black (0)", 10, canvasHeight + 190);
    
    // Slider labels (only displayed when sliders exist)
    if (redThresholdSlider && greenThresholdSlider && blueThresholdSlider && colorThresholdSlider1 && colorThresholdSlider2) {
        fill(255, 255, 0); // Yellow
        textSize(10);
        
        // RGB threshold processing sliders (controls row 3 A3-C3)
        text("A3 Red Threshold: " + redThresholdSlider.value(), 10, canvasHeight + 35);
        text("B3 Green Threshold: " + greenThresholdSlider.value(), w + 10, canvasHeight + 35);
        text("C3 Blue Threshold: " + blueThresholdSlider.value(), w*2 + 10, canvasHeight + 35);
        
        // Color space conversion threshold processing sliders (controls row 5 B5-C5)
        text("B5 HSV Threshold: " + colorThresholdSlider1.value(), w + 10, canvasHeight + 75);
        text("C5 LAB Threshold: " + colorThresholdSlider2.value(), w*2 + 10, canvasHeight + 75);
    }
}

// Color space conversion functions
function rgbToHsv(r, g, b) {
    let max = Math.max(r, g, b);
    let min = Math.min(r, g, b);
    let h, s, v = max;
    
    let d = max - min;
    s = max == 0 ? 0 : d / max;
    
    if (max == min) {
        h = 0;
    } else {
        switch (max) {
            case r: h = (g - b) / d + (g < b ? 6 : 0); break;
            case g: h = (b - r) / d + 2; break;
            case b: h = (r - g) / d + 4; break;
        }
        h /= 6;
    }
    
    return {h: h, s: s, v: v};
}

function rgbToLab(r, g, b) {
    // Simplified RGB-LAB conversion
    let x = r * 0.412453 + g * 0.357580 + b * 0.180423;
    let y = r * 0.212671 + g * 0.715160 + b * 0.072169;
    let z = r * 0.019334 + g * 0.119193 + b * 0.950227;
    
    x /= 0.95047;
    y /= 1.00000;
    z /= 1.08883;
    
    x = x > 0.008856 ? Math.pow(x, 1/3) : (7.787 * x + 16/116);
    y = y > 0.008856 ? Math.pow(y, 1/3) : (7.787 * y + 16/116);
    z = z > 0.008856 ? Math.pow(z, 1/3) : (7.787 * z + 16/116);
    
    let l = (116 * y) - 16;
    let a = 500 * (x - y);
    let bLab = 200 * (y - z);
    
    return {l: l, a: a, b: bLab};
}

///////////////////////////////////////////////////////////////
// USER INTERACTION: KEYBOARD INPUT HANDLING
// Handles snapshot triggering and face processing mode selection
///////////////////////////////////////////////////////////////
function keyPressed() {
    console.log("Key pressed: '" + key + "' (keyCode: " + keyCode + ")");
    
    // SPACE key or 'S' key: Trigger snapshot and start image processing
    if (key === ' ' || keyCode === 32 || key === 's' || key === 'S') {
        console.log("Snapshot triggered! Processing all images...");
        takeSnapshot = true;
        return false; // Prevent default browser behavior
    }
}

function keyReleased() {
    console.log("Key released: '" + key + "'");
}

///////////////////////////////////////////////////////////////
// USER INTERACTION: MOUSE INPUT HANDLING  
// Alternative method for snapshot triggering via mouse click
///////////////////////////////////////////////////////////////
function mousePressed() {
    console.log("Mouse clicked at coordinates: (" + mouseX + ", " + mouseY + ")");
    
    // Prevent snapshot when clicking on slider area (allow slider interaction)
    if (mouseY > canvasHeight && mouseY < canvasHeight + 100) {
        console.log("Clicked on slider area - allowing slider interaction");
        return true; // Allow slider operation
    }
    
    // Trigger snapshot when clicking on main canvas area
    if (mouseY < canvasHeight) {
        console.log("Canvas click detected - taking snapshot!");
        takeSnapshot = true;
    }
    
    return true; // Allow default mouse behavior
}

///////////////////////////////////////////////////////////////
// GLOBAL KEYBOARD EVENT HANDLER
// Backup event handler for browser compatibility and Step 13 face processing
///////////////////////////////////////////////////////////////
if (typeof window !== 'undefined') {
    window.addEventListener('keydown', function(event) {
        console.log("Global keydown event: " + event.key + " (code: " + event.code + ")");
        
        // Handle SPACE key globally (backup for p5.js keyPressed)
        if (event.code === 'Space' || event.key === ' ') {
            console.log("Global space key detected - triggering snapshot!");
            if (typeof takeSnapshot !== 'undefined') {
                takeSnapshot = true;
            }
            event.preventDefault();
        }
        
        // Step 13: Face processing mode selection (0-4 keys)
        if (event.key >= '1' && event.key <= '4') {
            faceProcessingMode = parseInt(event.key);
            console.log("Face processing mode changed to: " + faceProcessingMode);
            event.preventDefault();
        }
        if (event.key === '0') {
            faceProcessingMode = 0; // Reset to original face detection
            console.log("Face processing mode reset to original (0)");
            event.preventDefault();
        }
    });
}

// Step 13: Face processing functions
function processFaceImage() {
    if (!takeSnapshot || faces.length === 0) return;
    
    // Get the first detected face
    let face = faces[0];
    if (face[4] <= 1) return; // Skip if confidence is too low
    
    // Extract face region from webcam image and process directly
    let faceX = face[0];
    let faceY = face[1];
    let faceW = face[2];
    let faceH = face[3];
    
    // Process based on current mode - create image once and reuse
    if (!processedFaceImg) {
        processedFaceImg = createImage(w, h);
    }
    
    switch(faceProcessingMode) {
        case 0: // Original
            processedFaceImg.copy(webcamImg, faceX, faceY, faceW, faceH, 0, 0, w, h);
            break;
        case 1: // Grayscale
            createGrayscaleFaceOptimized(faceX, faceY, faceW, faceH);
            break;
        case 2: // Blur
            createBlurredFaceOptimized(faceX, faceY, faceW, faceH);
            break;
        case 3: // Color converted (reuse HSV from task 9)
            createColorConvertedFaceOptimized(faceX, faceY, faceW, faceH);
            break;
        case 4: // Pixelated
            createPixelatedFaceOptimized(faceX, faceY, faceW, faceH);
            break;
    }
}

function createGrayscaleFaceOptimized(faceX, faceY, faceW, faceH) {
    webcamImg.loadPixels();
    processedFaceImg.loadPixels();
    
    // Clear the processed image first
    for (let i = 0; i < processedFaceImg.pixels.length; i += 4) {
        processedFaceImg.pixels[i] = 0;
        processedFaceImg.pixels[i + 1] = 0;
        processedFaceImg.pixels[i + 2] = 0;
        processedFaceImg.pixels[i + 3] = 255;
    }
    
    // Process only the face region and scale to full image
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            // Map from output coordinates to face coordinates
            let srcX = Math.floor(faceX + (x / w) * faceW);
            let srcY = Math.floor(faceY + (y / h) * faceH);
            
            if (srcX >= 0 && srcX < w && srcY >= 0 && srcY < h) {
                let srcIndex = (srcY * w + srcX) * 4;
                let dstIndex = (y * w + x) * 4;
                
                let r = webcamImg.pixels[srcIndex];
                let g = webcamImg.pixels[srcIndex + 1];
                let b = webcamImg.pixels[srcIndex + 2];
                
                // Convert to grayscale
                let gray = 0.299 * r + 0.587 * g + 0.114 * b;
                
                processedFaceImg.pixels[dstIndex] = gray;
                processedFaceImg.pixels[dstIndex + 1] = gray;
                processedFaceImg.pixels[dstIndex + 2] = gray;
                processedFaceImg.pixels[dstIndex + 3] = 255;
            }
        }
    }
    
    processedFaceImg.updatePixels();
}

function createBlurredFaceOptimized(faceX, faceY, faceW, faceH) {
    webcamImg.loadPixels();
    processedFaceImg.loadPixels();
    
    // Simplified blur - reduce radius for performance
    let blurRadius = 3;
    
    // Clear the processed image first
    for (let i = 0; i < processedFaceImg.pixels.length; i += 4) {
        processedFaceImg.pixels[i] = 0;
        processedFaceImg.pixels[i + 1] = 0;
        processedFaceImg.pixels[i + 2] = 0;
        processedFaceImg.pixels[i + 3] = 255;
    }
    
    // Process with simplified sampling
    for (let y = 0; y < h; y += 2) { // Skip every other pixel for performance
        for (let x = 0; x < w; x += 2) {
            let srcX = Math.floor(faceX + (x / w) * faceW);
            let srcY = Math.floor(faceY + (y / h) * faceH);
            
            if (srcX >= blurRadius && srcX < w - blurRadius && 
                srcY >= blurRadius && srcY < h - blurRadius) {
                
                let totalR = 0, totalG = 0, totalB = 0, count = 0;
                
                // Simple box blur
                for (let dy = -blurRadius; dy <= blurRadius; dy += 2) {
                    for (let dx = -blurRadius; dx <= blurRadius; dx += 2) {
                        let sampleX = srcX + dx;
                        let sampleY = srcY + dy;
                        let index = (sampleY * w + sampleX) * 4;
                        
                        totalR += webcamImg.pixels[index];
                        totalG += webcamImg.pixels[index + 1];
                        totalB += webcamImg.pixels[index + 2];
                        count++;
                    }
                }
                
                let avgR = totalR / count;
                let avgG = totalG / count;
                let avgB = totalB / count;
                
                // Fill 2x2 block for performance
                for (let dy = 0; dy < 2 && y + dy < h; dy++) {
                    for (let dx = 0; dx < 2 && x + dx < w; dx++) {
                        let dstIndex = ((y + dy) * w + (x + dx)) * 4;
                        processedFaceImg.pixels[dstIndex] = avgR;
                        processedFaceImg.pixels[dstIndex + 1] = avgG;
                        processedFaceImg.pixels[dstIndex + 2] = avgB;
                        processedFaceImg.pixels[dstIndex + 3] = 255;
                    }
                }
            }
        }
    }
    
    processedFaceImg.updatePixels();
}

function createColorConvertedFaceOptimized(faceX, faceY, faceW, faceH) {
    webcamImg.loadPixels();
    processedFaceImg.loadPixels();
    
    // Clear the processed image first
    for (let i = 0; i < processedFaceImg.pixels.length; i += 4) {
        processedFaceImg.pixels[i] = 0;
        processedFaceImg.pixels[i + 1] = 0;
        processedFaceImg.pixels[i + 2] = 0;
        processedFaceImg.pixels[i + 3] = 255;
    }
    
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            let srcX = Math.floor(faceX + (x / w) * faceW);
            let srcY = Math.floor(faceY + (y / h) * faceH);
            
            if (srcX >= 0 && srcX < w && srcY >= 0 && srcY < h) {
                let srcIndex = (srcY * w + srcX) * 4;
                let dstIndex = (y * w + x) * 4;
                
                let r = webcamImg.pixels[srcIndex] / 255.0;
                let g = webcamImg.pixels[srcIndex + 1] / 255.0;
                let b = webcamImg.pixels[srcIndex + 2] / 255.0;
                
                // Reuse HSV conversion from task 9
                let hsv = rgbToHsv(r, g, b);
                
                processedFaceImg.pixels[dstIndex] = hsv.h * 255;
                processedFaceImg.pixels[dstIndex + 1] = hsv.s * 255;
                processedFaceImg.pixels[dstIndex + 2] = hsv.v * 255;
                processedFaceImg.pixels[dstIndex + 3] = 255;
            }
        }
    }
    
    processedFaceImg.updatePixels();
}

function createPixelatedFaceOptimized(faceX, faceY, faceW, faceH) {
    webcamImg.loadPixels();
    processedFaceImg.loadPixels();
    
    let blockSize = 8; // Larger blocks for better performance and visibility
    
    // Clear the processed image first
    for (let i = 0; i < processedFaceImg.pixels.length; i += 4) {
        processedFaceImg.pixels[i] = 0;
        processedFaceImg.pixels[i + 1] = 0;
        processedFaceImg.pixels[i + 2] = 0;
        processedFaceImg.pixels[i + 3] = 255;
    }
    
    // Process in blocks for pixelation effect
    for (let blockY = 0; blockY < h; blockY += blockSize) {
        for (let blockX = 0; blockX < w; blockX += blockSize) {
            // Sample center of block from face region
            let centerX = blockX + blockSize / 2;
            let centerY = blockY + blockSize / 2;
            
            let srcX = Math.floor(faceX + (centerX / w) * faceW);
            let srcY = Math.floor(faceY + (centerY / h) * faceH);
            
            if (srcX >= 0 && srcX < w && srcY >= 0 && srcY < h) {
                let srcIndex = (srcY * w + srcX) * 4;
                
                let r = webcamImg.pixels[srcIndex];
                let g = webcamImg.pixels[srcIndex + 1];
                let b = webcamImg.pixels[srcIndex + 2];
                
                // Convert to grayscale for pixelation
                let gray = 0.299 * r + 0.587 * g + 0.114 * b;
                
                // Fill the entire block with this value
                for (let y = blockY; y < Math.min(blockY + blockSize, h); y++) {
                    for (let x = blockX; x < Math.min(blockX + blockSize, w); x++) {
                        let dstIndex = (y * w + x) * 4;
                        processedFaceImg.pixels[dstIndex] = gray;
                        processedFaceImg.pixels[dstIndex + 1] = gray;
                        processedFaceImg.pixels[dstIndex + 2] = gray;
                        processedFaceImg.pixels[dstIndex + 3] = 255;
                    }
                }
            }
        }
    }
    
    processedFaceImg.updatePixels();
}
