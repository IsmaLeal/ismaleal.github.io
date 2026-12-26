/* The phone as a window on the sky (stage 5): where its back points, from where you are and at this
   moment, as a direction among the stars.

   Three things are needed, and the browser asks the reader for the first two:
     where the phone points   the orientation sensor: alpha, beta, gamma of the events
                              "deviceorientationabsolute" (measured from the north) and
                              "deviceorientation" (from anywhere); W3C DeviceOrientation Event, 2023
     where you are            latitude and longitude, from the browser's geolocation; until they
                              arrive, or if they never do, a guess from the time zone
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

   The north. On Android the absolute event has it. If only the other one arrives, the sky follows the
   phone but nobody knows where the north is: the reader drags the sky until it fits.
   Safari gives alpha from anywhere and, apart, the compass: the heading of the top of the phone. That
   heading cannot stand in for alpha: with the phone upright alpha and gamma mix, and past upright,
   which is how a phone is held to look at the sky, the top of the phone points backwards. So the
   compass is read only while the phone lies more or less flat, to learn how far alpha is from the
   north, and alpha is followed from then on.

   createPhoneSky(onAim, onState) gives { canTry, start(), stop(), turnNorth(degrees), knowsPlace(), keep(),
   putBack(kept) }.
     onAim(forward, up)   two directions among the stars, of length 1: where the back of the phone
                          points, and where the top of its screen points
     onState(state)       'asking', 'off', 'denied' (the reader said no to the sensor), 'noSensor' (no
                          reading arrives; if one does later, the state changes), and with the view
                          following the phone 'on', 'flat' (the phone has to lie flat for a moment, for
                          the compass) or 'noNorth' (the reader has to drag the sky)
     turnNorth(degrees)   corrects by hand where the north is, clockwise
     knowsPlace()         false while the place is a guess
     keep(), putBack(kept)   as it is now, and as it was: it stops, or starts again */

const DEGREE = Math.PI / 180;
const NO_SENSOR_MS = 6000;     // without a single reading by then, say so; and go on listening
const NO_NORTH_MS = 1500;      // readings, and none from the north by then: the reader finds it
const FLAT = [50, 35];         // degrees of beta and gamma within which the compass is trusted
const COMPASS_PACE = 0.04;     // of what is left, per reading: the compass trembles
const PLACE_OPTIONS = { timeout: 12000, maximumAge: 86400000 };
const CITORES = { latitude: 42.39, longitude: -3.98 };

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

/* Where the reader may be, from the time zone: good enough to see a sky at once. */
function guessPlace() {
  if (Intl.DateTimeFormat().resolvedOptions().timeZone === 'Europe/Madrid') return CITORES;
  const [winter, summer] = [0, 6].map((month) => -new Date(new Date().getFullYear(), month, 1).getTimezoneOffset());
  return { latitude: winter > summer ? -33 : 40, longitude: Math.min(winter, summer) / 4 };
}

const turnClockwise = ([east, north, up], angle) => [
  east * Math.cos(angle) + north * Math.sin(angle), north * Math.cos(angle) - east * Math.sin(angle), up];

export function createPhoneSky(onAim, onState) {
  let place = guessPlace();  // { latitude, longitude } in degrees
  let placeKnown = false;
  let attempt = 0;           // each start and each stop is another one: late answers to an old one do nothing
  let state = 'off';
  let correction = null;     // Safari: degrees clockwise from where alpha starts to the north
  let byHand = 0;            // the reader's own correction
  let firstReading = 0;      // when it arrived, in ms
  let lastAbsolute = -Infinity;
  let waiting = null;

  function setState(next) {
    if (next === state) return;
    state = next;
    onState(state);
  }

  /* angles: { alpha, beta, gamma }; fromNorth: degrees clockwise to add. */
  function point({ alpha, beta, gamma }, fromNorth) {
    const clockwise = (fromNorth + byHand) * DEGREE;
    const [x, y, z] = phoneAxes(alpha, beta, gamma).map((axis) => turnClockwise(axis, clockwise));
    const turn = screenTurn();
    const back = z.map((value) => -value);
    const top = x.map((value, i) => Math.sin(turn) * value + Math.cos(turn) * y[i]);
    const latitude = place.latitude * DEGREE;
    const sidereal = siderealTime(place.longitude);
    onAim(toStars(back, latitude, sidereal), toStars(top, latitude, sidereal));
  }

  /* Safari: how far the compass says the north is, learnt while the phone is flat. */
  function readCompass(event) {
    const { webkitCompassHeading: heading, webkitCompassAccuracy: accuracy } = event;
    if (heading < 0 || accuracy < 0) return;      // not calibrated
    if (Math.abs(event.beta) > FLAT[0] || Math.abs(event.gamma) > FLAT[1]) return;
    const [, [east, north]] = phoneAxes(event.alpha, event.beta, event.gamma);
    const measured = heading - Math.atan2(east, north) / DEGREE;
    if (correction === null) correction = measured;
    else correction += COMPASS_PACE * ((((measured - correction) % 360) + 540) % 360 - 180);
  }

  function onReading(event) {
    if (event.alpha === null || event.beta === null || event.gamma === null) return;
    const now = performance.now();
    firstReading ||= now;
    if (event.type === 'deviceorientationabsolute' || event.absolute) {
      lastAbsolute = now;
      point(event, 0);
      setState('on');
    } else if (typeof event.webkitCompassHeading === 'number') {
      readCompass(event);
      point(event, correction ?? 0);
      setState(correction === null ? 'flat' : 'on');
    } else if (now - lastAbsolute > NO_NORTH_MS && now - firstReading > NO_NORTH_MS) {
      point(event, 0);
      setState('noNorth');
    }
  }

  const EVENTS = ['deviceorientationabsolute', 'deviceorientation'];
  function deafen() {
    clearTimeout(waiting);
    for (const name of EVENTS) window.removeEventListener(name, onReading);
  }
  function listen() {
    deafen();
    firstReading = 0;
    lastAbsolute = -Infinity;
    correction = null;
    for (const name of EVENTS) window.addEventListener(name, onReading);
    waiting = setTimeout(() => {
      if (!firstReading) setState('noSensor');
    }, NO_SENSOR_MS);
  }
  // some phones stop the sensor with the page out of sight, and start counting alpha from elsewhere
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !['off', 'asking', 'denied'].includes(state)) listen();
  });

  function findPlace() {
    const found = ({ coords }) => {
      place = { latitude: coords.latitude, longitude: coords.longitude };
      placeKnown = true;
      onState(state);
    };
    const { geolocation } = navigator;
    // indoors the first try can run out of time: a second one, with everything the phone has
    geolocation?.getCurrentPosition(found, (error) => {
      if (error.code !== error.PERMISSION_DENIED) {
        geolocation.getCurrentPosition(found, () => {}, { ...PLACE_OPTIONS, timeout: 30000, enableHighAccuracy: true });
      }
    }, PLACE_OPTIONS);
  }

  const phone = {
    /* Worth offering: a device held in the hand, whose browser knows of orientation at all. */
    canTry: 'DeviceOrientationEvent' in window && window.matchMedia('(any-pointer: coarse)').matches,
    knowsPlace: () => placeKnown,

    /* Called from the tap on the button: Safari asks for the sensor only from inside a tap. The place
       is asked for once that is answered: of two questions at once, a browser may show only one. */
    async start(turned = 0) {
      attempt += 1;
      const mine = attempt;
      byHand = turned;
      setState('asking');
      let answer = 'granted';
      try {
        answer = await (DeviceOrientationEvent.requestPermission?.() ?? answer);
      } catch (error) {
        answer = 'denied';
      }
      if (mine !== attempt) return;
      if (answer !== 'granted') {
        setState('denied');
        return;
      }
      listen();
      if (!placeKnown) findPlace();
    },

    stop() {
      attempt += 1;
      deafen();
      setState('off');
    },

    turnNorth(degrees) {
      byHand += degrees;
    },

    keep: () => ({ state, byHand }),
    putBack(kept) {
      const isIdle = ['off', 'denied'].includes(state);
      if (['off', 'denied'].includes(kept.state)) {
        if (!isIdle || state !== kept.state) phone.stop();
        if (kept.state === 'denied') setState('denied');
      } else if (isIdle) phone.start(kept.byHand);
      else byHand = kept.byHand;
    },
  };
  return phone;
}
