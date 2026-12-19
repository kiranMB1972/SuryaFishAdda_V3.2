// V5.0: the labels of the AIR buttons. "AIR" stays short; the state button names the place the owner knows: AIR Karnataka, AIR Chennai, AIR Mumbai ...
const PLACE = { 'Tamil Nadu': 'Chennai', Maharashtra: 'Mumbai', 'Andhra Pradesh': 'Andhra', 'West Bengal': 'Kolkata', Telangana: 'Hyderabad', Gujarat: 'Ahmedabad' };
export const placeLabel = (state) => PLACE[state] || String(state || '');
/** Station name for the 4th button: without the "State · " front and the "(95 kbps)" tail. */
export const stationLabel = (title) => String(title || '').replace(/^[^·]{1,30}·\s*/, '').replace(/\s*\(\s*\d+\s*kbps\s*\)\s*$/i, '').replace(/^Air FM /i, 'AIR FM ').trim();
/** Width in characters for a select that shows this text (a little room for the arrow). */
export const widthCh = (text, min = 6, max = 30) => Math.max(min, Math.min(max, String(text || '').length + 4));
