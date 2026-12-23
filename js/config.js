// Размеры: на телефоне экран шире и текст крупнее.
const TOUCH = matchMedia('(pointer: coarse)').matches;
// ширина игры под пропорции экрана (пересчитывается при повороте)
const fitWidth = () => Math.round(Math.min(1900, Math.max(1280, 720 * Math.max(innerWidth, innerHeight) / Math.min(innerWidth, innerHeight))));
let VW = fitWidth();
const UI = TOUCH ? 1.3 : 1;
// Всё, что можно менять без правки игры.
const CONFIG = {
  title: 'Новогодняя сказка Ники',
  heroName: 'Ника',
  password: '21.08.2003',
  video: 'assets/video.enc',          // зашифрованное видео, делается на странице encrypt.html
  letter: 'Ника, ты прошла все шесть миров и нашла то, что было спрятано только для тебя. С Новым годом! Пусть в нём будет много чудес.'
};
