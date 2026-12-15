// The dashboard's script. In the repository this is not needed: web/registry-app.jsx is the
// bundle entry (src/build.mjs) and mounts itself into web/index.html. Here it is supplied
// explicitly, so the page states which script it is loading.
import { mount } from './web/registry-app.jsx';

if (document.getElementById('root')) mount();
