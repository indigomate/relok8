import React, { useRef } from 'react';
import { useInView } from 'motion/react';

/** An editorial illustration of the boundary between a home and its tenancies. */
export function PropertyDnaFlow({ locale }: { locale: 'en' | 'pl' }) {
  const pl = locale === 'pl';
  const root = useRef<HTMLElement>(null);
  const visible = useInView(root, { once: true, amount: 0.2 });

  return (
    <figure ref={root} className={`company-dna-story-visual r8-dna-flow${visible ? ' is-visible' : ''}`}>
      <div className="r8-dna-flow-image">
        <img src="/images/listing_warsaw_mokotow_1790621438299.jpg" alt={pl ? 'Przykładowe wnętrze mieszkania' : 'Illustrative apartment interior'} width={1600} height={1068} />
        <span className="r8-dna-flow-photo-label">{pl ? 'Jeden lokal' : 'One home'}</span>
      </div>
      <figcaption className="r8-dna-flow-caption">
        <div className="r8-dna-flow-intro">
          <span>{pl ? 'Property DNA · model koncepcyjny' : 'Property DNA · conceptual model'}</span>
          <strong>{pl ? 'Historia lokalu. Prywatność mieszkańców.' : 'Continuity for the home. Privacy for its people.'}</strong>
        </div>
        <div className="r8-dna-flow-boundaries">
          <div><span>{pl ? 'Zostaje z lokalem' : 'Stays with the home'}</span><p>{pl ? 'Układ, wyposażenie i historia techniczna.' : 'Layout, fixtures and structural history.'}</p></div>
          <div><span>{pl ? 'Pozostaje prywatne' : 'Stays private'}</span><p>{pl ? 'Umowy, wiadomości i dane każdego najmu.' : 'Documents, messages and each tenancy’s records.'}</p></div>
        </div>
      </figcaption>
    </figure>
  );
}
