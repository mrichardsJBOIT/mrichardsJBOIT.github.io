(() => {
  const brands = {
    trsolutions: {
      name: 'TR Solutions', domain: 'trsolutions.dev', mark: 'TR',
      subtitle: 'Practical software delivery',
      description: 'Compare Australian AI hosting and model API costs, and estimate a customer price for your next AI workflow.',
      enquiry: 'Discuss an AI workflow',
      icon: 'trsolutions-mark.svg'
    },
    gr8ful: {
      name: 'Gr8ful Dev', domain: 'www.gr8ful.dev', mark: 'G8',
      subtitle: 'Mark Richards · software engineer',
      description: 'Explore the cost of running AI in Australia. Compare providers, model APIs and the economics of hosting your own service.',
      enquiry: 'Talk to Mark',
      icon: 'gr8ful-logo.png'
    }
  };
  const hostname = location.hostname.toLowerCase();
  const hostBrand = /(^|\.)gr8ful\.dev$/.test(hostname) ? 'gr8ful'
    : /(^|\.)trsolutions\.dev$/.test(hostname) ? 'trsolutions' : null;
  const preview = new URLSearchParams(location.search).get('brand');
  const key = hostBrand || (Object.hasOwn(brands, preview) ? preview : document.documentElement.dataset.brand) || 'trsolutions';
  const brand = brands[key] || brands.trsolutions;
  document.documentElement.dataset.brand = key;
  document.title = `Australian AI Compute Calculator | ${brand.name}`;
  document.querySelector('link[rel="icon"]').href = brand.icon;
  document.querySelector('meta[name="theme-color"]').content = key === 'gr8ful' ? '#f4efe6' : '#f5efe7';

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-brand-home]').forEach(link => {
      link.href = `https://${brand.domain}/`;
      link.setAttribute('aria-label', `${brand.name} home`);
      link.querySelector('.brand-name').textContent = brand.name;
      link.querySelector('.brand-subtitle').textContent = brand.subtitle;
      link.querySelector('img').src = brand.icon;
    });
    document.querySelector('[data-brand-description]').textContent = brand.description;
    document.querySelectorAll('[data-brand-contact]').forEach(link => {
      link.href = `https://${brand.domain}/contact`;
      link.querySelector('span').textContent = brand.enquiry;
    });
    document.querySelectorAll('[data-brand-pricing]').forEach(label => {
      label.textContent = 'YOUR SERVICE PRICING';
    });
  });
})();
