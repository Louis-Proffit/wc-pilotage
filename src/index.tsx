import domReady from '@wordpress/dom-ready';
import {createRoot} from '@wordpress/element';

import App from './App';

domReady(() => {
    const root = createRoot(
        document.getElementById('wc-pilotage-plugin')
    );
    root.render(<App/>);
});