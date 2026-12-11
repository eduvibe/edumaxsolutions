import React from 'react';
export function Wordmark({ logo }) {
  return (
    <span className="wordmark">
      <img
        src={logo || '/bravo.png'}
        alt={logo ? 'School logo' : ''}
        draggable="false"
        width="32"
        height="32"
      />
      Bravo Central
    </span>
  );
}
