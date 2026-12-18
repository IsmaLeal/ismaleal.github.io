/* The phone as a window on the sky (stage 4): where its back points, from where you are and at this
   moment, as a direction among the stars.

   Three things are needed, and the browser asks the reader for the first two:
     where the phone points   the orientation sensor: alpha, beta, gamma of the event
                              "deviceorientation" (W3C DeviceOrientation Event, 2023), measured
                              from the north, the east and the up of where you are
     where you are            latitude and longitude, from the browser's geolocation
     when                     the clock: the sky turns once every sidereal day

   From the phone to the ground: the event's three angles turn the phone's own axes into east,
   north and up, R = Rz(alpha) Rx(beta) Ry(gamma) (the matrix of the W3C specification). The back of
   the phone is its axis −z, and the top of the screen its axis +y, turned by the screen's own turn
   when the phone is held sideways.
   From the ground to the stars: the stars' x, y, z are equatorial (x towards right ascension 0,
   z towards the north celestial pole). At latitude φ and local sidereal time θ, up, north and east
   are, in those axes,
     up = (cos φ cos θ, cos φ sin θ, sin φ)
     north = (−sin φ cos θ, −sin φ sin θ, cos φ)
     east = (−sin θ, cos θ, 0)
   and θ is the Greenwich mean sidereal time plus the longitude, with
     GMST = 280.46061837° + 360.98564736629° (JD − 2451545.0)
   (Meeus, Astronomical Algorithms, 2nd ed., 1998, eq. 12.4, without its tiny terms in T² and T³).
   The catalogue's positions are of the year 2000; the sky has shifted by about a third of a degree
   since then, less than the width of the Moon.

   createPhoneSky(onAim, onState) gives { canTry, start(), stop() }.
     onAim(forward, up)   two directions among the stars, of length 1: where the back of the phone
                          points, and where the top of its screen points
     onState(state)       'asking', 'on', 'off', 'noSensor' (no direction arrives), 'noPlace' (no
                          position), 'denied' (the reader said no to the sensor) */

const DEGREE = Math.PI / 180;
const NO_SENSOR_MS = 2500;     // without a single reading by then, the phone has no sensor to give

/* The equatorial direction of a direction given as east, north and up, at latitude φ and local
   sidereal time θ, both in radians. */
function toStars([east, north, up], latitude, sidereal) {
  const [cf, sf, ct, st] = [Math.cos(latitude), Math.sin(latitude), Math.cos(sidereal), Math.sin(sidereal)];
  return [
    east * -st + north * -sf * ct + up * cf * ct,
    east * ct + north * -sf * st + up * cf * st,
    north * cf + up * sf,
  ];
}

/* Local sidereal time, in radians, at this moment and east longitude (degrees). */
function siderealTime(longitude) {
  const julianDay = Date.now() / 86400000 + 2440587.5;
  const gmst = 280.46061837 + 360.98564736629 * (julianDay - 2451545.0);
  return (((gmst + longitude) % 360) + 360) % 360 * DEGREE;
}

/* The columns of R: the phone's axes x, y, z as east, north, up. */
function phoneAxes(alpha, beta, gamma) {
  const [ca, sa, cb, sb, cg, sg] = [alpha, alpha, beta, beta, gamma, gamma]
    .map((angle, i) => (i % 2 ? Math.sin(angle * DEGREE) : Math.cos(angle * DEGREE)));
  return [
    [ca * cg - sa * sb * sg, cg * sa + ca * sb * sg, -cb * sg],
    [-cb * sa, ca * cb, sb],
    [ca * sg + cg * sa * sb, sa * sg - ca * cg * sb, cb * cg],
  ];
}

const screenTurn = () => (screen.orientation?.angle ?? window.orientation ?? 0) * DEGREE;

export function createPhoneSky(onAim, onState) {
  let place = null;          // { latitude, longitude } in degrees
  let on = false;
  let heard = false;         // has any reading with a direction arrived?
  let eventName = '';
  let waiting = null;

  function onReading(event) {
    let alpha = event.alpha;
    // Safari gives the compass apart: degrees clockwise from the north
    if (typeof event.webkitCompassHeading === 'number') alpha = 360 - event.webkitCompassHeading;
    else if (eventName === 'deviceorientation' && !event.absolute) return;   // not measured from the north
    if (alpha === null || event.beta === null || event.gamma === null || !place) return;
    heard = true;
    const [x, y, z] = phoneAxes(alpha, event.beta, event.gamma);
    const turn = screenTurn();
    const back = z.map((value) => -value);
    const top = x.map((value, i) => Math.sin(turn) * value + Math.cos(turn) * y[i]);
    const latitude = place.latitude * DEGREE;
    const sidereal = siderealTime(place.longitude);
    onAim(toStars(back, latitude, sidereal), toStars(top, latitude, sidereal));
  }

  function listen() {
    eventName = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
    window.addEventListener(eventName, onReading);
    heard = false;
    clearTimeout(waiting);
    waiting = setTimeout(() => {
      if (on && !heard) {
        stop();
        onState('noSensor');
      }
    }, NO_SENSOR_MS);
  }

  function stop() {
    on = false;
    clearTimeout(waiting);
    if (eventName) window.removeEventListener(eventName, onReading);
  }

  return {
    /* Worth offering: a device held in the hand, whose browser knows of orientation at all. */
    canTry: 'DeviceOrientationEvent' in window && window.matchMedia('(pointer: coarse)').matches,

    /* Called from the tap on the button: Safari asks for the sensor only from inside a tap. */
    start() {
      on = true;
      onState('asking');
      const sensor = typeof DeviceOrientationEvent.requestPermission === 'function'
        ? DeviceOrientationEvent.requestPermission() : Promise.resolve('granted');
      const where = new Promise((resolve, reject) => {
        if (!navigator.geolocation) reject(new Error('no geolocation'));
        else navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 15000, maximumAge: 3600000 });
      });
      sensor.then((answer) => {
        if (answer !== 'granted') throw new Error('denied');
        return where.then((position) => {
          place = { latitude: position.coords.latitude, longitude: position.coords.longitude };
        }, () => { throw new Error('noPlace'); });
      }).then(() => {
        if (!on) return;
        listen();
        onState('on');
      }, (error) => {
        stop();
        if (error.message !== 'noPlace' && error.message !== 'denied') console.error(error);   // a fault of the page, not an answer of the reader
        onState(error.message === 'noPlace' ? 'noPlace' : 'denied');
      });
    },

    stop() {
      stop();
      onState('off');
    },
  };
}
