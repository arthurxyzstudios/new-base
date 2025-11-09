module.exports = (sock, m) => {
    // Extract pesan
    const messageType = Object.keys(m.message)[0];
    const text = m.message.conversation || 
                 m.message.extendedTextMessage?.text || 
                 m.message.imageMessage?.caption || '';
    
    const sender = m.key.remoteJid;
    const isGroup = sender.endsWith('@g.us');

    // Simple command handler
    const command = text.toLowerCase().split(' ')[0];
    
    switch(command) {
        case 'ping':
            sock.sendMessage(sender, { text: '🏓 Pong!' });
            break;
            
        case 'hai':
        case 'halo':
            sock.sendMessage(sender, { text: 'Halo! Bot aktif.' });
            break;
            
        case 'info':
            const info = `🤖 Bot Info:
• User: ${sock.user?.id || 'Unknown'}
• Group: ${isGroup ? 'Yes' : 'No'}
• Sender: ${sender}`;
            sock.sendMessage(sender, { text: info });
            break;
            
        default:
            // Auto reply untuk pesan biasa
            if (text && !m.key.fromMe) {
                sock.sendMessage(sender, { 
                    text: `Kamu mengirim: "${text}"\n\nKetik "ping" untuk test bot` 
                });
            }
            break;
    }
};