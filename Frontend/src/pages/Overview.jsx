import React from 'react';
import logo from '../picture/logo.png';

export default function Overview() {
  return (
    <div className="grid min-h-full place-items-center">
      <img
        src={logo}
        alt="KL University logo"
        className="erp-home-logo h-auto w-48 max-w-full object-contain sm:w-64 lg:w-80"
      />
    </div>
  );
}
