// interaction.js
document.addEventListener('DOMContentLoaded', () => {
  // Rating interaction - Static 1 star rating
  const ratingEl = document.getElementById('ratingStars');
  const filled = ratingEl && ratingEl.querySelector('.stars-filled');
  const countEl = document.getElementById('ratingCount');
  let selectedRating = 1; // Static rating of 1 star

  function setFillPercent(pct) {
    if (!filled) return;
    filled.style.width = pct + '%';
    if (ratingEl) {
      ratingEl.setAttribute('aria-valuenow', String((pct/100)*5));
    }
  }

  if (ratingEl) {
    // Remove interactive behavior - rating is now static
    // Initialize to 1 star (20% of the rating bar)
    setFillPercent(20);
    if (countEl) countEl.textContent = '1 Year of Experience';
    
    // Disable cursor pointer since it's not interactive
    ratingEl.style.cursor = 'default';
  }

  // Floating like animation
  const likeBtn = document.querySelector('.btn-secondary');
  if (likeBtn) {
    likeBtn.addEventListener('click', (ev) => {
      const rect = likeBtn.getBoundingClientRect();
      const clone = document.createElement('div');
      clone.className = 'floating-like';
      clone.innerHTML = `
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"></path></svg>`;
      document.body.appendChild(clone);
      // position center of button
      const startX = rect.left + rect.width / 2;
      const startY = rect.top + rect.height / 2;
      clone.style.left = startX + 'px';
      clone.style.top = startY + 'px';

      // force reflow then animate
      requestAnimationFrame(() => clone.classList.add('animate'));

      // remove after animation
      clone.addEventListener('animationend', () => clone.remove(), { once: true });
    });
  }
});
