/** First focusable element of every page: lets keyboard and screen-reader users skip the header. */
export function SkipLink() {
  return (
    <a
      className="skip-link"
      href="#contenido"
      onClick={(event) => {
        event.preventDefault();
        const main = document.getElementById('contenido');
        main?.focus({ preventScroll: true });
        main?.scrollIntoView({ block: 'start' });
      }}
    >
      Saltar al contenido
    </a>
  );
}
