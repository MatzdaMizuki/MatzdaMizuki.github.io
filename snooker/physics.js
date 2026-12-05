// Matter.js module aliases
const Engine = Matter.Engine;
const World = Matter.World;
const Bodies = Matter.Bodies;
const Body = Matter.Body;
const Events = Matter.Events;

// Physics engine and world
let engine;
let world;

function setupMatter() {
  engine = Engine.create();
  world = engine.world;
  world.gravity.y = 0; // Set to 0 for snooker (no vertical gravity)
  Engine.run(engine);
}

//  function for collision detection to prompt the user of the type of impact
// e.g. cue-red, cue-colour, cue-cushion
/*
To implement collision detection specific to the cue ball using matter.js, 
use the Events.on(engine, 'collisionStart', callback) listener to monitor when collisions begin. 
Then, in the callback, we check if the cue ball is one of the two colliding bodies and identify the other object to log the type of collision.
*/
/*
Events.on(engine, 'collisionStart', function (event) {
  for (let pair of event.pairs) {
    let bodyA = pair.bodyA;
    let bodyB = pair.bodyB;

    // Check if one of them is the cue ball
    let cue = cueBall?.body;
    if (!cue) return;

    if (bodyA === cue || bodyB === cue) {
      let other = (bodyA === cue) ? bodyB : bodyA;

      // Check what the cue ball collided with
      if (other.label === 'ball') {
        console.log('Cue hit a red or color ball');
      } else if (other.label === 'cushion') {
        console.log('Cue hit a cushion');
      } else {
        console.log('Cue hit something else');
      }
    }
  }
});*/
