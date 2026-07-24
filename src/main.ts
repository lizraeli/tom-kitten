import { createController } from './engine/controller';
import book from './books/tom-kitten/content';
import './style.css';

const container = document.getElementById('app')!;
const controller = createController({ container, book });
controller.start();
