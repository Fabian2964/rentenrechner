import { render } from 'preact';
import { App } from './ui/App';
import { meldeHoehe } from './ui/einbettung';
import './ui/styles.css';

render(<App />, document.getElementById('app')!);
meldeHoehe();
