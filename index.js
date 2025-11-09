const { default: makeWASocket, useMultiFileAuthState } = require("@whiskeysockets/baileys");
const readline = require("readline");
const pino = require("pino");

const question = (text) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    return new Promise((resolve) => rl.question(text, resolve));
};

let reconnectAttempts = 0;
const maxReconnectAttempts = 5;

async function startBot() {
    try {
        console.log('🔄 Menghubungkan ke WhatsApp...');
        
        const { state, saveCreds } = await useMultiFileAuthState("session");
        
        const sock = makeWASocket({
            auth: state,
            printQRInTerminal: false,
            connectTimeoutMs: 30000,
            logger: pino({ level: "silent" }),
        });

        sock.ev.on('connection.update', (update) => {
            const { connection, lastDisconnect } = update;
            
            console.log('📶 Status:', connection);
            
            if (connection === 'open') {
                console.log('✅ Terhubung ke WhatsApp!');
                reconnectAttempts = 0; // Reset counter
                
                if (!sock.authState.creds.registered) {
                    requestPairingCode(sock);
                } else {
                    console.log('🤖 Bot sudah login:', sock.user.id);
                }
            }
            
            if (connection === 'close') {
                reconnectAttempts++;
                console.log(`❌ Koneksi terputus (attempt ${reconnectAttempts}/${maxReconnectAttempts})`);
                
                if (reconnectAttempts >= maxReconnectAttempts) {
                    console.log('🚫 Gagal reconnect, coba beberapa saat lagi');
                    process.exit(1);
                }
                
                setTimeout(startBot, 5000);
            }
        });

        sock.ev.on('creds.update', saveCreds);
        sock.ev.on('messages.upsert', (chatUpdate) => {
            const m = chatUpdate.messages[0];
            if (m.message) require('./messageHandler')(sock, m);
        });

    } catch (error) {
        console.log('🚨 Error:', error.message);
        if (reconnectAttempts < maxReconnectAttempts) {
            setTimeout(startBot, 5000);
        }
    }
}

async function requestPairingCode(sock) {
    try {
        const phoneNumber = await question('📱 Masukan nomor (contoh: 6288289283539): ');
        console.log('⏳ Meminta pairing code...');
        
        // Timeout untuk request pairing code
        const pairingPromise = sock.requestPairingCode(phoneNumber.trim());
        const timeoutPromise = new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Timeout: Gagal mendapatkan pairing code')), 30000)
        );
        
        const code = await Promise.race([pairingPromise, timeoutPromise]);
        
        console.log(`\n🎯 PAIRING CODE: ${code}`);
        console.log('📲 Buka WhatsApp → Linked Devices → Link a Device');
        console.log('🔢 Masukkan kode di atas\n');
        
    } catch (err) {
        console.log('❌ Gagal minta pairing code:', err.message);
        console.log('\n💡 Tips:');
        console.log('1. Cek koneksi internet');
        console.log('2. Pastikan format nomor benar (62xxx)');
        console.log('3. Coba dengan jaringan berbeda\n');
        
        // Coba lagi
        setTimeout(() => requestPairingCode(sock), 3000);
    }
}

startBot();