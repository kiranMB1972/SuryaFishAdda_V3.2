import React, { useEffect, useState } from 'react';
import { radio } from '../devotional-radio/state.js';
import { radioBar } from './store.js';

/** V3.0: the space kept in the top header for the docked radio bar (the bar itself lives in <body> and sits exactly on this slot). */
export default function RadioSlot() {
  const bar = radioBar();
  const [on, setOn] = useState(radio.isOn());
  const [docked, setDocked] = useState(bar.docked());
  useEffect(() => radio.subscribe(setOn), []);
  useEffect(() => bar.subscribe(() => setDocked(bar.docked())), []);
  return <span className={'radio-slot' + (on && docked ? ' open' : '')} aria-hidden="true"><span id="radio-slot" className="radio-slot-in" /></span>;
}
