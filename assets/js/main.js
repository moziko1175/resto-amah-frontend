const API_BASE = 'http://192.168.1.8:8080/api';

let keranjang = {};

function showAlert(msg) {
    alert(msg);
}

async function prosesCheckout() {
    const namaPelanggan = document.getElementById('nama-pelanggan').value;

    if (namaPelanggan.trim() === '') {
        showAlert('Silakan masukkan nama Anda terlebih dahulu!');
        return;
    }

    if (Object.keys(keranjang).length === 0) {
        showAlert('Keranjang Anda masih kosong!');
        return;
    }

    let totalBelanja = 0;
    let teksWA = `Halo Resto Amah, saya (${namaPelanggan}) ingin memesan:\n\n`;

    for (const id in keranjang) {
        const item = keranjang[id];
        totalBelanja += item.harga * item.jumlah;
        teksWA += `- ${item.nama} (${item.jumlah} porsi)\n`;
    }
    teksWA += `\nTotal Bayar: Rp ${totalBelanja.toLocaleString('id-ID')}`;

    try {
        const respons = await fetch(`${API_BASE}/transaksi`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                namaPelanggan: namaPelanggan,
                totalBelanja: totalBelanja
            })
        });

        if (respons.ok) {
            const nomorWA = "6285810654518";
            const urlWA = `https://wa.me/${nomorWA}?text=${encodeURIComponent(teksWA)}`;
            const a = document.createElement('a');
            a.href = urlWA;
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
            document.body.appendChild(a);
            a.click();
            a.remove();
            // jangan reload otomatis agar UX tidak terganggu
        } else {
            showAlert('Gagal menyimpan pesanan ke database!');
        }
    } catch (error) {
        showAlert('Server tidak dapat dihubungi!');
    }
}

async function muatDaftarMenu() {
    const wadahMenu = document.getElementById('wadah-menu');
    wadahMenu.innerHTML = '';
    try {
        const respons = await fetch(`${API_BASE}/menu`);
        if (!respons.ok) throw new Error('Fetch menu gagal');
        const dataMenu = await respons.json();

        dataMenu.forEach(menu => {
            if (!menu.tersedia) return;

            const col = document.createElement('div');
            col.className = 'col-12 col-md-6';

            const card = document.createElement('div');
            card.className = 'card shadow-sm border-0';

            const body = document.createElement('div');
            body.className = 'card-body d-flex justify-content-between align-items-center';

            const info = document.createElement('div');
            const h6 = document.createElement('h6');
            h6.className = 'mb-1 fw-bold';
            h6.textContent = menu.namaMenu;
            const small = document.createElement('small');
            small.className = 'text-success fw-bold';
            small.textContent = 'Rp ' + Number(menu.harga).toLocaleString('id-ID');
            info.appendChild(h6);
            info.appendChild(small);

            const btnGroup = document.createElement('div');
            btnGroup.className = 'btn-group btn-group-sm';

            const btnMinus = document.createElement('button');
            btnMinus.className = 'btn btn-outline-secondary';
            btnMinus.type = 'button';
            btnMinus.textContent = '-';
            btnMinus.addEventListener('click', () => ubahPorsi(menu.id, menu.namaMenu, menu.harga, -1));

            const spanJumlah = document.createElement('span');
            spanJumlah.id = `jumlah-${menu.id}`;
            spanJumlah.className = 'btn btn-light disabled';
            spanJumlah.textContent = '0';

            const btnPlus = document.createElement('button');
            btnPlus.className = 'btn btn-outline-primary';
            btnPlus.type = 'button';
            btnPlus.textContent = '+';
            btnPlus.addEventListener('click', () => ubahPorsi(menu.id, menu.namaMenu, menu.harga, 1));

            btnGroup.appendChild(btnMinus);
            btnGroup.appendChild(spanJumlah);
            btnGroup.appendChild(btnPlus);

            body.appendChild(info);
            body.appendChild(btnGroup);
            card.appendChild(body);
            col.appendChild(card);
            wadahMenu.appendChild(col);
        });

    } catch (error) {
        console.error(error);
        wadahMenu.innerHTML = '<div class="col-12"><p class="text-center text-danger">Gagal memuat menu.</p></div>';
    }
}

function ubahPorsi(id, namaMenu, harga, perubahan) {
    if (!keranjang[id]) {
        keranjang[id] = {
            nama: namaMenu,
            harga: Number(harga),
            jumlah: 0
        };
    }

    keranjang[id].jumlah += perubahan;

    const jumlahEl = document.getElementById(`jumlah-${id}`);
    if (keranjang[id].jumlah <= 0) {
        delete keranjang[id];
        if (jumlahEl) jumlahEl.textContent = '0';
    } else {
        if (jumlahEl) jumlahEl.textContent = keranjang[id].jumlah;
    }

    perbaruiTotal();
}

function perbaruiTotal() {
    let totalBelanja = 0;

    for (const idMenu in keranjang) {
        totalBelanja += keranjang[idMenu].harga * keranjang[idMenu].jumlah;
    }

    const el = document.getElementById('total-harga');
    if (el) el.textContent = totalBelanja.toLocaleString('id-ID');
}

document.addEventListener('DOMContentLoaded', () => {
    // tombol checkout
    const btnCheckout = document.querySelector('button[onclick="prosesCheckout()"]');
    if (btnCheckout) {
        btnCheckout.removeAttribute('onclick');
        btnCheckout.addEventListener('click', prosesCheckout);
    }

    muatDaftarMenu();
});
