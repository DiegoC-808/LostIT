let delete_account_modal;
let selected_avatar,
    profile_avatar;

// Pinta los datos del usuario en la vista del perfil
function showProfile(user){
    let avatar = document.getElementById('profileAvatar');

    document.getElementById('profileName').innerText = user.name;
    document.getElementById('profileEmail').innerText = user.email;
    document.getElementById('profileFullName').innerText = user.name;
    document.getElementById('profileEmailDetail').innerText = user.email;
    document.getElementById('profileCreatedAt').innerText = formatCreated(user.created_at);

    if (user.role == 'admin') {
        document.getElementById('profileRole').innerText = 'Administrador';
    }
    else {
        document.getElementById('profileRole').innerText = 'Usuario';
    }

    profile_avatar = user.avatar;
    if (user.avatar) {
        avatar.src = user.avatar;
        avatar.style.display = 'block';
    }
    else {
        avatar.style.display = 'none';
    }
}

function loadProfile(){
    let user = getUser();

    callServer('/api/users/' + user.id, {
        headers: authHeaders()
    })
    .then(response => readResponse(response))
    .then(result => {
        if (result == undefined) return;
        saveUser(result);
        showProfile(result);
    })
    .catch(err => {
        console.error('Error al cargar el perfil:', err);
    });
}

function showEditSection(){
    let user = getUser();

    document.getElementById('editName').value = user.name;
    document.getElementById('editEmail').value = user.email;
    document.getElementById('editAvatar').value = '';
    selected_avatar = undefined;
    showAvatarPreview(profile_avatar);
    hideMessage(document.getElementById('profileError'));

    document.getElementById('profileViewSection').hidden = true;
    document.getElementById('editProfileSection').hidden = false;
}

function showAvatarPreview(avatar){
    let preview = document.getElementById('editAvatarPreview');

    if (avatar) {
        preview.src = avatar;
        preview.style.display = 'block';
    }
    else {
        preview.style.display = 'none';
    }
}

// La foto se lee con FileReader y se manda como texto base64, igual que las fotos de las publicaciones
function readAvatar(){
    let input = document.getElementById('editAvatar');
    let file = input.files[0];
    let error_box = document.getElementById('profileError');

    hideMessage(error_box);
    selected_avatar = undefined;
    if (file == undefined) {
        showAvatarPreview(profile_avatar);
        return;
    }
    if (!file.type.includes('image/')) {
        showMessage(error_box, 'Solo se pueden subir imágenes');
        input.value = '';
        showAvatarPreview(profile_avatar);
        return;
    }
    if (file.size > 2 * 1024 * 1024) {
        showMessage(error_box, 'La foto puede pesar máximo 2MB');
        input.value = '';
        showAvatarPreview(profile_avatar);
        return;
    }

    let reader = new FileReader();
    reader.onload = function(){
        selected_avatar = reader.result;
        showAvatarPreview(selected_avatar);
    };
    reader.readAsDataURL(file);
}

function showViewSection(){
    document.getElementById('profileViewSection').hidden = false;
    document.getElementById('editProfileSection').hidden = true;
}

function updateProfile(){
    event.preventDefault();
    let user = getUser();
    let data = new FormData(event.target);
    let error_box = document.getElementById('profileError');
    let user_data = Object.fromEntries(data.entries());

    // La foto solo se manda si eligieron una nueva
    if (selected_avatar != undefined) {
        user_data.avatar = selected_avatar;
    }

    hideMessage(error_box);

    callServer('/api/users/' + user.id, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify(user_data)
    })
    .then(response => readResponse(response, error_box))
    .then(result => {
        if (result == undefined) return;
        saveUser(result);
        showProfile(result);
        document.getElementById('userNameNav').innerText = 'Hola, ' + result.name;
        showViewSection();
        alert("Perfil actualizado");
    })
    .catch(err => {
        console.error('Error al actualizar el perfil:', err);
    });
}

function deleteAccount(){
    event.preventDefault();
    let user = getUser();
    let data = new FormData(event.target);
    let error_box = document.getElementById('deleteAccountError');

    hideMessage(error_box);

    // El servidor pide la contraseña en el body para borrar la cuenta
    callServer('/api/users/' + user.id, {
        method: 'DELETE',
        headers: authHeaders(),
        body: JSON.stringify(Object.fromEntries(data.entries()))
    })
    .then(response => readResponse(response, error_box))
    .then(result => {
        if (result == undefined) return;
        delete_account_modal.hide();
        alert("Tu cuenta se eliminó");
        logout();
    })
    .catch(err => {
        console.error('Error al eliminar la cuenta:', err);
    });
}

if (sessionStorage.token) {
    delete_account_modal = new bootstrap.Modal(document.getElementById('deleteAccountModal'));

    document.getElementById('editProfileButton').addEventListener('click', showEditSection);
    document.getElementById('cancelEdit').addEventListener('click', showViewSection);
    document.getElementById('editProfileForm').addEventListener('submit', updateProfile);
    document.getElementById('editAvatar').addEventListener('change', readAvatar);
    document.getElementById('deleteAccountForm').addEventListener('submit', deleteAccount);

    showProfile(getUser());
    loadProfile();
}
