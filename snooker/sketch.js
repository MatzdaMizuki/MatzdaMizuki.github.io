// Global Variable Setup
  // === Table Dimensions and Ball Sizes ===
  let tableWidth = 900;
  let tableHeight = tableWidth / 2;
  let ballDiameter = tableWidth / 36;
  let pocketDiameter = ballDiameter * 1.5; // Will change in easy mode (key 4,5,6)

  // === Game Objects ===
  let cueBall;
  let redBalls = [];
  let colorBalls = [];
  let colorBallSpots; 

  // === Cue Control Variables ===
  let isDragging = false;
  let dragStart = null;
  let maxDragDistance = 50; // Max distance player can pull for shot power

  // === Table Boundaries and Pocket Positions ===
  let cushions = [];
  let cushionThickness = 10;
  let pockets = [];

  // === Game State Tracking ===
  let lastPotted = null;           
  let lastPottedWasColor = false; // Flag to prevent illegal double color potting

  // === Ghost Mode (Replay Feature) ===
  let shotHistory = [];       // Stores past shots for Ghost Rival Mode
  let ghostCueBall = null;    // Cue ball for ghost replay
  let ghostShots = [];        // Shot data to replay

  // === UI: Warning Display ===
  let warningMessage = '';
  let warningTimer = 0;

  // === Game Logic Helper ===
  // This function checks whether all red balls are cleared.
  // If so, the game enters the "color clearance phase," where
  // players must pot colored balls in a specific order.
  function isColorClearancePhase() {
    return redBalls.length === 0;
  }

  // === Ball Class ===
  // Represents either a red, colored, or cue ball on the table
  class Ball {
    constructor(x, y, color, isCue = false, ballType = '') {
      this.color = color;
      this.isCue = isCue;
      this.ballType = ballType; // Used in checkPocketedBalls() to determine ball type

      this.body = Bodies.circle(x, y, ballDiameter / 2, {
        restitution: 0.4,         // Bounciness (1.0 = perfect bounce, 0 = no bounce)
        friction: 0.001,          // Interaction with surfaces
        frictionAir: 0.005,       // Simulates air resistance
        label: isCue ? 'cue' : 'ball' // Used in collision detection
      });

      // Add ballType to body for collision handling
      this.body.ballType = ballType;
      World.add(world, this.body);
    }

    show() {
      fill(this.color);
      stroke(0);
      strokeWeight(1);
      let pos = this.body.position;
      ellipse(pos.x, pos.y, ballDiameter);
    }
  }

  // === Setup Cushions: Static Boundaries Around Table Edges ===
  function setupCushions() {
    let cushionOptions = {
      isStatic: true,
      restitution: 0.7,
      label: 'cushion' // used for collision detection
    };

    // Top and bottom cushions
    cushions.push(Bodies.rectangle(width / 2, cushionThickness, width - 2 * cushionThickness, 20, cushionOptions)); // Top
    cushions.push(Bodies.rectangle(width / 2, height - cushionThickness, width - 2 * cushionThickness, 20, cushionOptions)); // Bottom

    // Left and right cushions
    cushions.push(Bodies.rectangle(cushionThickness, height / 2, 20, height - 2 * cushionThickness, cushionOptions)); // Left
    cushions.push(Bodies.rectangle(width - cushionThickness, height / 2, 20, height - 2 * cushionThickness, cushionOptions)); // Right

    for (let c of cushions) {
      World.add(world, c);
    }
  }

  // === Draw Table: Felt, Cushions, Pockets, and D-Zone ===
  function drawTable() {
    // Step 1: Draw brown outer cushion area (entire table background)
    fill(139, 69, 19); // Dark brown
    noStroke();
    rect(0, 0, width, height);

    // Step 2: Draw green felt area inside cushion
    fill(0, 100, 0);
    rect(cushionThickness, cushionThickness, width - 2 * cushionThickness, height - 2 * cushionThickness);

    // Step 3: Draw six pockets as black circles
    fill(0);
    let r = pocketDiameter / 2;
    ellipse(cushionThickness, cushionThickness, pocketDiameter);                        // Top-left
    ellipse(width / 2, cushionThickness, pocketDiameter);                               // Top-middle
    ellipse(width - cushionThickness, cushionThickness, pocketDiameter);               // Top-right
    ellipse(cushionThickness, height - cushionThickness, pocketDiameter);              // Bottom-left
    ellipse(width / 2, height - cushionThickness, pocketDiameter);                     // Bottom-middle
    ellipse(width - cushionThickness, height - cushionThickness, pocketDiameter);      // Bottom-right

    // Step 4: Draw D-zone (arc and vertical center line)
    stroke(255);
    noFill();
    let dRadius = tableHeight / 6;
    let dCenterX = tableWidth / 4;
    let dCenterY = tableHeight / 2;
    arc(dCenterX, dCenterY, dRadius * 2, dRadius * 2, HALF_PI, -HALF_PI);
    line(tableWidth / 2, cushionThickness, tableWidth / 2, height - cushionThickness);
  }

  function setup() {
    createCanvas(tableWidth, tableHeight).parent('game');

    // Designated positions for each color ball. Used when keyboard 1 is pressed.
    colorBallSpots = {
      yellow: createVector(width * 0.25, height * 0.75),         // D-zone bottom left
      green:  createVector(width * 0.25, height * 0.25),         // D-zone top left
      brown:  createVector(width * 0.25, height * 0.5),          // D-zone center
      blue:   createVector(width * 0.5, height * 0.5),           // Table center
      pink:   createVector(width * 0.65, height * 0.5),          // Just before red triangle
      black:  createVector(width * 0.9, height * 0.5)            // Near top cushion
    };
    

    // Set up pockets
    pockets = [
      createVector(cushionThickness, cushionThickness),                             // Top-left
      createVector(width / 2, cushionThickness),                                    // Top-middle
      createVector(width - cushionThickness, cushionThickness),                     // Top-right
      createVector(cushionThickness, height - cushionThickness),                    // Bottom-left
      createVector(width / 2, height - cushionThickness),                           // Bottom-middle
      createVector(width - cushionThickness, height - cushionThickness)             // Bottom-right
    ];

    setupMatter();
    setupCushions();      // Create cushion boundaries
    drawTable();
    setupMatter();
      setupCushions();      // Cushion boundaries are created
      drawTable();
      // Detect cue ball collisions
        // Collision detection: prompt the user of the type of impact (e.g. cue-red, cue-color, cue-cushion)
        // To implement collision detection specific to the cue ball using matter.js,
        // use the Events.on(engine, 'collisionStart', callback) listener to monitor when collisions begin.
        // Then, in the callback (here, handleCueCollision), we check if the cue ball is one of the two colliding bodies
        // and identify the other object to log the type of collision.
      Events.on(engine, 'collisionStart', function(event) {
        for (let pair of event.pairs) {
          handleCueCollision(pair);
        }
      });
  }

  function draw() {
    background(0, 100, 0);
  
    // Step 1: Draw table background and layout
    drawTable();
  
    // Step 2: Show cue ball if it exists
    if (cueBall) cueBall.show();
  
    // Extension: Draw ghost cue ball if in ghost mode
    if (ghostCueBall) {
      drawGhostCueBall();
    }
  
    // Step 3: Show red and colored balls
    for (let ball of redBalls) {
      ball.show();
    }
    for (let ball of colorBalls) {
      ball.show();
    }
  
    // Step 4: Draw cue line while dragging
    if (isDragging && cueBall) {
      let pos = cueBall.body.position;
      let dragVector = createVector(mouseX - pos.x, mouseY - pos.y);
      let maxDragDistance = 150;
  
      if (dragVector.mag() > maxDragDistance) {
        dragVector.setMag(maxDragDistance); // limit the line length
      }
  
      // Draw a white line from the cue ball in the direction of dragging.
      // The line length is capped to match the maximum allowed cue force.
      stroke(255);
      strokeWeight(2);
      line(pos.x, pos.y, pos.x + dragVector.x, pos.y + dragVector.y);
    }
  
    // Step 5: Check if any ball has been pocketed
    checkPocketedBalls();
  
    // Step 6: Display warning message if needed (e.g., two color balls potted in sequence)
    if (warningTimer > 0) {
      fill(255, 0, 0);
      textSize(20);
      textAlign(CENTER, CENTER);
      text(warningMessage, width / 2, height - 30);
      warningTimer--;
    }
  }
  
// === Key Press Handler ===
// Triggers ball setup or ghost mode based on user input (keys 1–6, G)
  function keyPressed() {
    if (key === '1') {
      pocketDiameter = ballDiameter * 1.5; // normal mode
      setupStandardBalls();
      console.log("Key 1 pressed: Standard triangle setup with red and color balls.");
    } else if (key === '2') {
      pocketDiameter = ballDiameter * 1.5;
      setupRandomReds();
      console.log("Key 2 pressed: Random red balls only.");
    } else if (key === '3') {
      pocketDiameter = ballDiameter * 1.5;
      setupRandomAll();
      console.log("Key 3 pressed: Random red and color balls.");
    } else if (key === '4') {
      pocketDiameter = ballDiameter * 5; // easy mode
      setupRedOnlyNearPockets();
      console.log("Key 4 pressed: Red balls only placed near pockets and D-zone.");
    } else if (key === '5') {
      pocketDiameter = ballDiameter * 5;
      setupColorOnlyNearPockets();
      console.log("Key 5 pressed: Color balls only placed near pockets — to demo illegal move warning.");
    } else if (key === '6') {
      pocketDiameter = ballDiameter * 5;
      setupMixedNearPockets();
      console.log("Key 6 pressed: Mixed red and color balls placed near pockets and D-zone.");
    } else if (key === 'G' || key === 'g') {
      ghostShots = [...shotHistory];
      playGhostShot();
      console.log("Key G pressed: Playing ghost shot.");
    }
  }

  // === Utility: Clear Existing Balls from Table ===
  // Removes all red and color balls from the Matter.js world
  // and resets the corresponding arrays. Used before any new setup.
  function clearBalls() {
    for (let b of redBalls) {
      World.remove(world, b.body);
    }
    for (let b of colorBalls) {
      World.remove(world, b.body);
    }
    redBalls = [];
    colorBalls = [];
  }
  // === Key 1: Standard Setup with 15 Reds and 6 Color Balls ===
  function setupStandardBalls() {
    clearBalls();
    cueBall = null; // Let user place it manually in D-zone

    // --- RED BALLS: triangle of 15 ---
    let startX = width * 0.6;
    let startY = height / 2;
    let spacing = ballDiameter + 2;
    let rows = 5;
    let count = 0;

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col <= row; col++) {
        if (count >= 15) break;
        let x = startX + row * (spacing * 0.87); // tighter triangle
        let y = startY - row * spacing / 2 + col * spacing;
        redBalls.push(new Ball(x, y, color(255, 0, 0), false, 'red'));
        count++;
      }
    }

    // --- COLOR BALLS: official snooker spots ---
    colorBallSpots = {
      yellow: createVector(width * 0.25, height * 0.75),   // Left-bottom D corner
      green:  createVector(width * 0.25, height * 0.25),   // Left-top D corner
      brown:  createVector(width * 0.25, height * 0.5),    // Center of D
      blue:   createVector(width * 0.5, height * 0.5),     // Center of table
      pink:   createVector(startX - spacing * 1.5, height * 0.5), // In front of reds
      black:  createVector(width * 0.9, height * 0.5)      // Near top cushion
    };

    colorBalls.push(new Ball(colorBallSpots.yellow.x, colorBallSpots.yellow.y, color(255, 255, 0), false, 'yellow'));
    colorBalls.push(new Ball(colorBallSpots.green.x,  colorBallSpots.green.y,  color(0, 255, 0),   false, 'green'));
    colorBalls.push(new Ball(colorBallSpots.brown.x,  colorBallSpots.brown.y,  color(139, 69, 19), false, 'brown'));
    colorBalls.push(new Ball(colorBallSpots.blue.x,   colorBallSpots.blue.y,   color(0, 0, 255),   false, 'blue'));
    colorBalls.push(new Ball(colorBallSpots.pink.x,   colorBallSpots.pink.y,   color(255, 105, 180), false, 'pink'));
    colorBalls.push(new Ball(colorBallSpots.black.x,  colorBallSpots.black.y,  color(0),           false, 'black'));

    console.log("Key 1 pressed: Standard snooker setup with 15 reds + 6 color balls.");
  }

  // === Key 2: Random Red Balls Only ===
  // Places 10 red balls at random positions across the table.
  function setupRandomReds() {
    clearBalls();

    for (let i = 0; i < 10; i++) {
      let x = random(width * 0.3, width * 0.9);
      let y = random(height * 0.1, height * 0.9);
      redBalls.push(new Ball(x, y, color(255, 0, 0), false, 'red'));
    }
  }
  // === Key 3: Random Red and Color Balls ===
  // Sets up 10 red balls and 3 color balls at random positions.
  // This function reuses setupRandomReds() to place red balls,
  // then adds 3 color balls separately. Useful for testing mixed interactions.
  function setupRandomAll() {
    setupRandomReds(); // Reuse existing function to place 10 random red balls

    // Add 3 color balls at random locations
    colorBalls.push(new Ball(random(width * 0.3, width * 0.9), random(height), color(255, 255, 0), false, 'yellow'));
    colorBalls.push(new Ball(random(width * 0.3, width * 0.9), random(height), color(0, 0, 255), false, 'blue'));
    colorBalls.push(new Ball(random(width * 0.3, width * 0.9), random(height), color(0, 255, 0), false, 'green'));
  }

  // === Key 4: Red Balls Near Pockets and in D-Zone ===
  // Places 6 red balls near each pocket and a 3x3 red grid in the D-zone.
  // Used for demo/testing with large pockets (easy mode).
  function setupRedOnlyNearPockets() {
    clearBalls();

    let spacing = ballDiameter + 5;

    // Red balls near 6 pockets (TL, BL, TR, BR, TM, BM)
    redBalls.push(new Ball(cushionThickness + pocketDiameter, cushionThickness + pocketDiameter, color(255, 0, 0), false, 'red'));
    redBalls.push(new Ball(cushionThickness + pocketDiameter, height - cushionThickness - pocketDiameter, color(255, 0, 0), false, 'red'));
    redBalls.push(new Ball(width - cushionThickness - pocketDiameter, cushionThickness + pocketDiameter, color(255, 0, 0), false, 'red'));
    redBalls.push(new Ball(width - cushionThickness - pocketDiameter, height - cushionThickness - pocketDiameter, color(255, 0, 0), false, 'red'));
    redBalls.push(new Ball(width / 2, cushionThickness + pocketDiameter + 10, color(255, 0, 0), false, 'red'));
    redBalls.push(new Ball(width / 2, height - cushionThickness - pocketDiameter - 10, color(255, 0, 0), false, 'red'));

    // Grid of red balls in D-zone
    let startX = tableWidth / 4 - spacing;
    let startY = tableHeight / 2 - spacing;
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        let x = startX + i * spacing;
        let y = startY + j * spacing;
        redBalls.push(new Ball(x, y, color(255, 0, 0), false, 'red'));
      }
    }

    console.log("Demo mode: red balls near pockets and D-zone");
  }

  // === Key 5: Color Balls Only Near Pockets ===
  // Places 4 colored balls near the corner pockets, with no red balls.
  // Useful for testing illegal move detection (e.g., two color balls potted in a row).
  function setupColorOnlyNearPockets() {
    clearBalls(); // No red balls added

    // Place color balls near 4 corner pockets
    colorBalls.push(new Ball(cushionThickness + pocketDiameter, cushionThickness + pocketDiameter, color(255, 255, 0), false, 'yellow')); // TL
    colorBalls.push(new Ball(cushionThickness + pocketDiameter, height - cushionThickness - pocketDiameter, color(0, 255, 0), false, 'green')); // BL
    colorBalls.push(new Ball(width - cushionThickness - pocketDiameter, cushionThickness + pocketDiameter, color(0, 0, 255), false, 'blue')); // TR
    colorBalls.push(new Ball(width - cushionThickness - pocketDiameter, height - cushionThickness - pocketDiameter, color(255, 165, 0), false, 'orange')); // BR

    console.log("Demo mode: color balls near pockets and D-zone");
  }
  // === Key 6: Mixed Red and Color Balls for Easy Testing ===
  // Places 3 red balls away from D-zone and 6 colored balls near the D-zone.
  // Designed for testing color re-spotting and illegal move warnings.
  function setupMixedNearPockets() {
    clearBalls();

    // RED BALLS: a few placed away from the D-zone
    redBalls.push(new Ball(width * 0.65, height * 0.25, color(255, 0, 0), false, 'red'));
    redBalls.push(new Ball(width * 0.7, height * 0.5, color(255, 0, 0), false, 'red'));
    redBalls.push(new Ball(width * 0.65, height * 0.75, color(255, 0, 0), false, 'red'));

    // COLOR BALLS: positioned neatly near the D-zone with correct ballType
    let dX = tableWidth / 4;
    let dY = tableHeight / 2;
    let offset = ballDiameter + 10;

    colorBalls.push(new Ball(dX - offset, dY - 2 * offset, color(255, 255, 0), false, 'yellow'));
    colorBalls.push(new Ball(dX + offset, dY - offset, color(0, 255, 0), false, 'green'));
    colorBalls.push(new Ball(dX - offset, dY, color(139, 69, 19), false, 'brown'));
    colorBalls.push(new Ball(dX + offset, dY, color(0, 0, 255), false, 'blue'));
    colorBalls.push(new Ball(dX - offset, dY + offset, color(255, 105, 180), false, 'pink'));
    colorBalls.push(new Ball(dX + offset, dY + 2 * offset, color(0), false, 'black'));

    console.log("Demo mode: Red balls away from D-zone, all color balls near D-zone for easy re-spotting test.");
  }
  // === Ghost Mode: Play a Previously Recorded Shot (Key G) ===
  // Creates a transparent cue ball and replays one shot from history.
  // When G key is pressed, trigger ghost replay by copying current shot history
  // Using ... spread operator to creates a shallow copy of the shotHistory array.
  // This creates a new array that contains the same elements, but not the same reference. 
  // So if we later modify ghostShots, it won’t affect shotHistory.
  function playGhostShot() {
    if (ghostShots.length === 0) {
      console.log("No ghost data available.");
      return;
    }
    // Choose one random shot from history
    let shot = random(ghostShots);
    // Create the ghost cue ball at the original position
    ghostCueBall = new Ball(shot.cuePosition.x, shot.cuePosition.y, color(255, 255, 255, 100));
    // Wait one frame to ensure the ball is initialized, then apply force
    setTimeout(() => {
      let angle = shot.aimAngle;
      let forceMag = shot.force;
      let fx = cos(angle) * forceMag;
      let fy = sin(angle) * forceMag;
      Body.applyForce(ghostCueBall.body, ghostCueBall.body.position, {
        x: fx,
        y: fy
      });
      console.log("Replaying ghost shot!");
    }, 100); // small delay to allow Matter.js body creation
  }

  // === Ghost Mode: Draw Transparent Ghost Cue Ball ===
  function drawGhostCueBall() {
    if (ghostCueBall) {
      let pos = ghostCueBall.body.position;
      push();
      fill(255, 255, 255, 100); // White with alpha for transparency
      noStroke();
      ellipse(pos.x, pos.y, ballDiameter);
      pop();
    }
  }
  // === Mouse Pressed: Place Cue Ball or Start Dragging ===
  function mousePressed() {
    // If the cue ball doesn't exist yet, allow the player to place it in the D-zone
    if (!cueBall) {
      let click = createVector(mouseX, mouseY);
      let dCenter = createVector(tableWidth / 4, tableHeight / 2);
      let distance = p5.Vector.dist(click, dCenter);

      // Only allow placement if the click is within the D-zone radius
      if (distance <= tableHeight / 6) {
        cueBall = new Ball(mouseX, mouseY, color(255), true);
      }
      return;
    }

    // Cue dragging logic — if player clicks on the existing cue ball
    let pos = cueBall.body.position;
    let d = dist(mouseX, mouseY, pos.x, pos.y);
    if (d < ballDiameter / 2) {
      isDragging = true;
      dragStart = createVector(mouseX, mouseY);
    }
  }
  // === Mouse Released: Apply Force to Cue Ball and Save for Ghost Mode ===
  function mouseReleased() {
    if (isDragging) {
      let dragEnd = createVector(mouseX, mouseY);
      let force = p5.Vector.sub(dragStart, dragEnd);

      // Limit the force magnitude to avoid unrealistic cue ball speed
      let maxDragDistance = 100;
      if (force.mag() > maxDragDistance) {
        force.setMag(maxDragDistance);
      }

      // Scale the force to control shot power
      force.mult(0.0008);

      // Apply the calculated force to the cue ball
      console.log("Force magnitude applied:", force.mag());
      Body.applyForce(cueBall.body, cueBall.body.position, {
        x: force.x,
        y: force.y
      });

      // Save shot metadata for Ghost Mode replay
      let cuePos = cueBall.body.position;
      let angle = atan2(dragStart.y - dragEnd.y, dragStart.x - dragEnd.x);
      let magnitude = force.mag();

      shotHistory.push({
        cuePosition: { x: cuePos.x, y: cuePos.y },
        aimAngle: angle,
        force: magnitude,
        frameNumber: frameCount
      });

      console.log("Saved shot:", shotHistory[shotHistory.length - 1]);

      isDragging = false;
      dragStart = null;
    }
  }

  // Handle collisions involving the cue ball.
  // This is called by the collision listener in setup() when any collision starts.
  function handleCueCollision(pair) {
    const { bodyA, bodyB } = pair;
    let cue = null;
    let other = null;

    // Determine which body is the cue ball
    if (bodyA.label === 'cue') {
      cue = bodyA;
      other = bodyB;
    } else if (bodyB.label === 'cue') {
      cue = bodyB;
      other = bodyA;
    }

    if (!cue || !other) return; // Skip if cue ball isn't involved

    // Identify what the cue collided with
    if (other.label === 'ball') {
      if (other.ballType === 'red') {
        console.log('cue-red');
      } else if (other.ballType === 'color') {
        console.log('cue-colour');
      }
    } else if (other.label === 'cushion') {
      console.log('cue-cushion');
    }

    // Full debug message for clarity
    console.log("Collision detected:", cue.label, "hit", other.label, "of type", other.ballType || 'n/a');
  }


  // Step 7: Check if any ball is inside the pocket.
  // This is called every frame in draw() to compare ball positions with pockets.
  function checkPocketedBalls() {
    let pocketThreshold = pocketDiameter * 0.6; // Detection range

    // === Check Red Balls ===
    for (let i = redBalls.length - 1; i >= 0; i--) {
      let ball = redBalls[i];
      let pos = ball.body.position;

      for (let pocket of pockets) {
        if (dist(pos.x, pos.y, pocket.x, pocket.y) < pocketThreshold) {
          World.remove(world, ball.body);
          redBalls.splice(i, 1);

          console.log(`Red ball removed from world at (${pos.x.toFixed(1)}, ${pos.y.toFixed(1)})`);

          lastPottedWasColor = false;
          lastPotted = 'red';
          break;
        }
      }
    }

    // === Check Color Balls ===
    for (let i = colorBalls.length - 1; i >= 0; i--) {
      let ball = colorBalls[i];
      let pos = ball.body.position;

      for (let pocket of pockets) {
        if (dist(pos.x, pos.y, pocket.x, pocket.y) < pocketThreshold) {
          if (isColorClearancePhase()) {
            // Remove permanently if in clearance phase
            World.remove(world, ball.body);
            colorBalls.splice(i, 1);
            console.log("Color ball potted and removed (clearance phase).");
          } else {
            // Re-spot if position is defined
            let spot = colorBallSpots[ball.ballType];
            if (spot) {
              Body.setPosition(ball.body, { x: spot.x, y: spot.y });
              Body.setVelocity(ball.body, { x: 0, y: 0 });
              console.log(`${ball.ballType} re-spotted at (${spot.x.toFixed(0)}, ${spot.y.toFixed(0)})`);
            } else {
              // Remove if no re-spot location (e.g., special color like orange)
              World.remove(world, ball.body);
              colorBalls.splice(i, 1);
              console.log("Special color ball potted and removed.");
            }
          }

          // Show illegal move warning if two color balls in a row
          if (!isColorClearancePhase() && lastPottedWasColor) {
            warningMessage = 'Illegal move: Two consecutive colored balls potted!';
            warningTimer = 180;
          }

          lastPottedWasColor = true;
          lastPotted = 'color';
          break;
        }
      }
    }

    // === Check Cue Ball ===
    if (cueBall) {
      let pos = cueBall.body.position;

      for (let pocket of pockets) {
        if (dist(pos.x, pos.y, pocket.x, pocket.y) < pocketThreshold) {
          World.remove(world, cueBall.body);
          cueBall = null;

          console.log("Cue ball potted. Please place it back in the D-zone.");
          console.log("Cue ball potted. But lastPottedWasColor is still", lastPottedWasColor);

          lastPotted = 'cue'; // Optional for rule tracking or replay
          break;
        }
      }
    }
  }

