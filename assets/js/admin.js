const API_BASE = 'http://192.168.1.8:8080/api';
let semuaTransaksi = [];

function showAlert(msg) {
    alert(msg);
}

async function cekLogin() {
    const namaPengguna = document.getElementById('input-username').value;
    const sandi = document.getElementById('input-password').value;

    try {
        const respons = await fetch(`${API_BASE}/admin/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: namaPengguna, password: sandi })
        });

        if (respons.ok) {
            const dataAdmin = await respons.json();
            showAlert('Selamat datang, ' + (dataAdmin.namaLengkap || namaPengguna) + '!');

            document.getElementById('halaman-login').style.display = 'none';
            document.getElementById('halaman-admin').style.display = 'block';
            muatDataAdmin();
        } else {
            showAlert('Username atau Password salah! Akses ditolak.');
            document.getElementById('input-password').value = '';
        }
    } catch (error) {
        showAlert('Tidak dapat menghubungi server. Pastikan backend menyala.');
    }
}

async function muatDataAdmin() {
    try {
        const resMenu = await fetch(`${API_BASE}/menu`);
        if (!resMenu.ok) throw new Error('Gagal fetch menu');
        const dataMenu = await resMenu.json();

        const tbodyMenu = document.getElementById('tabel-menu');
        tbodyMenu.innerHTML = '';

        dataMenu.forEach(menu => {
            const tr = document.createElement('tr');
            const tdId = document.createElement('td'); tdId.textContent = menu.id;
            const tdNama = document.createElement('td'); tdNama.textContent = menu.namaMenu;
            const tdHarga = document.createElement('td'); tdHarga.textContent = 'Rp ' + Number(menu.harga).toLocaleString('id-ID');
            const tdStatus = document.createElement('td');
            const spanStatus = document.createElement('span');
            spanStatus.className = menu.tersedia ? 'badge bg-success' : 'badge bg-danger';
            spanStatus.textContent = menu.tersedia ? 'Tersedia' : 'Habis';
            tdStatus.appendChild(spanStatus);

            const tdAksi = document.createElement('td');
            const btnEdit = document.createElement('button');
            btnEdit.className = 'btn btn-warning btn-sm me-1';
            btnEdit.type = 'button';
            btnEdit.textContent = 'Edit';
            btnEdit.addEventListener('click', () => editMenu(menu.id, menu.namaMenu, menu.harga, menu.tersedia));

            const btnHapus = document.createElement('button');
            btnHapus.className = 'btn btn-danger btn-sm';
            btnHapus.type = 'button';
            btnHapus.textContent = 'Hapus';
            btnHapus.addEventListener('click', () => hapusMenu(menu.id));

            tdAksi.appendChild(btnEdit);
            tdAksi.appendChild(btnHapus);

            tr.appendChild(tdId);
            tr.appendChild(tdNama);
            tr.appendChild(tdHarga);
            tr.appendChild(tdStatus);
            tr.appendChild(tdAksi);

            tbodyMenu.appendChild(tr);
        });

        const resTransaksi = await fetch(`${API_BASE}/transaksi`);
        if (!resTransaksi.ok) throw new Error('Gagal fetch transaksi');
        semuaTransaksi = await resTransaksi.json();
        renderTransaksi();

    } catch (error) {
        console.error(error);
        showAlert('Gagal memuat data dari server!');
    }
}

function renderTransaksi() {
    const filter = document.getElementById('filter-waktu').value;
    const now = new Date();
    let totalPendapatan = 0;
    const tbody = document.getElementById('tabel-transaksi');
    tbody.innerHTML = '';

    const trxDifilter = semuaTransaksi.filter(trx => {
        if (!trx.waktuPesan) return true;
        const tDate = new Date(trx.waktuPesan);
        if (filter === 'hari_ini') {
            return tDate.getDate() === now.getDate() && tDate.getMonth() === now.getMonth() && tDate.getFullYear() === now.getFullYear();
        } else if (filter === 'minggu_ini') {
            const diffDays = Math.floor((now - tDate) / (1000 * 60 * 60 * 24));
            return diffDays <= 7 && diffDays >= 0;
        } else if (filter === 'bulan_ini') {
            return tDate.getMonth() === now.getMonth() && tDate.getFullYear() === now.getFullYear();
        } else if (filter === 'tahun_ini') {
            return tDate.getFullYear() === now.getFullYear();
        }
        return true;
    });

    trxDifilter.forEach(trx => {
        totalPendapatan += Number(trx.totalBelanja || 0);
        const tr = document.createElement('tr');
        const tdId = document.createElement('td'); tdId.textContent = trx.id;
        const tdWaktu = document.createElement('td'); tdWaktu.textContent = trx.waktuPesan ? new Date(trx.waktuPesan).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : '-';
        const tdNama = document.createElement('td'); tdNama.textContent = trx.namaPelanggan;
        const tdTotal = document.createElement('td'); tdTotal.textContent = 'Rp ' + Number(trx.totalBelanja).toLocaleString('id-ID');

        tr.appendChild(tdId);
        tr.appendChild(tdWaktu);
        tr.appendChild(tdNama);
        tr.appendChild(tdTotal);

        tbody.appendChild(tr);
    });

    document.getElementById('total-pendapatan').textContent = totalPendapatan.toLocaleString('id-ID');
}

function editMenu(id, namaMenu, harga, tersedia) {
    document.getElementById('input-id').value = id;
    document.getElementById('input-nama').value = namaMenu;
    document.getElementById('input-harga').value = harga;
    document.getElementById('input-status').value = tersedia ? 'true' : 'false';
}

function resetForm() {
    document.getElementById('input-id').value = '';
    document.getElementById('form-detail-menu').reset();
}

document.addEventListener('DOMContentLoaded', () => {
    const btnLogin = document.querySelector('button[onclick="cekLogin()"]');
    if (btnLogin) {
        btnLogin.removeAttribute('onclick');
        btnLogin.addEventListener('click', cekLogin);
    }

    document.getElementById('form-detail-menu').addEventListener('submit', async function (e) {
        e.preventDefault();
        const idMenu = document.getElementById('input-id').value;
        const payload = {
            namaMenu: document.getElementById('input-nama').value,
            harga: Number(document.getElementById('input-harga').value),
            tersedia: document.getElementById('input-status').value === 'true'
        };

        if (idMenu !== '') payload.id = parseInt(idMenu);

        try {
            const res = await fetch(`${API_BASE}/menu`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            if (res.ok) {
                resetForm();
                muatDataAdmin();
            } else {
                showAlert('Gagal menyimpan menu');
            }
        } catch (error) {
            showAlert('Server tidak dapat dihubungi');
        }
    });

    window.hapusMenu = async function (id) {
        if (!confirm('Yakin ingin menghapus menu ini?')) return;
        try {
            const res = await fetch(`${API_BASE}/menu/${id}`, { method: 'DELETE' });
            if (res.ok) muatDataAdmin(); else showAlert('Gagal menghapus menu');
        } catch (error) {
            showAlert('Server tidak dapat dihubungi');
        }
    };

    // render when filter berubah
    const filter = document.getElementById('filter-waktu');
    if (filter) filter.addEventListener('change', renderTransaksi);
});
