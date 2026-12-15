(function(){
                    const kategori = document.getElementById('kategori');
                    const anakSection = document.getElementById('fields-anak');
                    const pengasuhSection = document.getElementById('fields-pengasuh');

                    function setRequired(container, required) {
                        const controls = container.querySelectorAll('input, select, textarea');
                        controls.forEach(c => {
                            if(required) c.setAttribute('required','required');
                            else c.removeAttribute('required');
                        });
                    }

                    function updateFields() {
                        const val = kategori.value;
                        if (val === 'anak') {
                            anakSection.style.display = 'block';
                            pengasuhSection.style.display = 'none';
                            setRequired(anakSection, true);
                            setRequired(pengasuhSection, false);
                        } else if (val === 'pengasuh') {
                            anakSection.style.display = 'none';
                            pengasuhSection.style.display = 'block';
                            setRequired(anakSection, false);
                            setRequired(pengasuhSection, true);
                        } else {
                            anakSection.style.display = 'none';
                            pengasuhSection.style.display = 'none';
                            setRequired(anakSection, false);
                            setRequired(pengasuhSection, false);
                        }
                    }

                    kategori.addEventListener('change', updateFields);
                    // Initialize on load in case of browser restoring value
                    document.addEventListener('DOMContentLoaded', updateFields);
                })();