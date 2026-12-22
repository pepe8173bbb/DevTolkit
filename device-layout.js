(() => {
    const mobileLayout = window.matchMedia('(max-width: 900px)');

    const updateDeviceLayout = () => {
        document.body.dataset.deviceLayout = mobileLayout.matches ? 'mobile' : 'desktop';
    };

    updateDeviceLayout();
    mobileLayout.addEventListener('change', updateDeviceLayout);
})();
