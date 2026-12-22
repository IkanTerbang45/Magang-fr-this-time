const deleteDialog = document.getElementById('profile-delete-dialog');
const deleteQuestion = document.getElementById('profile-delete-question');
const deleteForm = document.getElementById('profile-delete-form');
const deleteInput = document.getElementById('profile-delete-confirmation');
const confirmDelete = document.getElementById('confirm-profile-delete');
const deletePhrase = document.getElementById('profile-delete-phrase').textContent;

document.getElementById('open-profile-delete').addEventListener('click', () => {
    deleteForm.reset();
    confirmDelete.disabled = true;
    deleteQuestion.hidden = false;
    deleteForm.hidden = true;
    deleteDialog.showModal();
});

document.getElementById('continue-profile-delete').addEventListener('click', () => {
    deleteQuestion.hidden = true;
    deleteForm.hidden = false;
    deleteInput.focus();
});

deleteDialog.querySelectorAll('[data-cancel-delete]').forEach(button => {
    button.addEventListener('click', () => deleteDialog.close());
});

deleteInput.addEventListener('input', () => {
    confirmDelete.disabled = deleteInput.value !== deletePhrase;
});

deleteForm.addEventListener('submit', event => {
    if (deleteInput.value !== deletePhrase) event.preventDefault();
});
