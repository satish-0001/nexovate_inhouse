frappe.pages['whatsapp-manager'].on_page_load = function (wrapper) {
    var page = frappe.ui.make_app_page({
        parent: wrapper,
        title: 'WhatsApp Manager',
        single_column: true
    });

    // Load Socket.io Client from local assets (using nexovate assets)
    frappe.require('/assets/nexovate/js/socket.io.min.js', function () {
        init_whatsapp_ui(page);
    });
}

function init_whatsapp_ui(page) {
    const $body = $(page.body);
    $body.find('.page-content').empty(); // Clear default content

    // Main App Layout matching WhatsApp Web style
    const appLayout = `
        <div class="wa-app-container">
            <!-- Sidebar (Left) -->
            <div class="wa-sidebar">
                <div class="wa-sidebar-header">
                    <div class="wa-avatar" id="my-avatar">You</div>
                    <div class="wa-header-icons">
                         <button class="btn btn-xs" id="btn-refresh-chats" title="Refresh Chats">↻</button>
                         <button class="btn btn-xs btn-danger" id="btn-logout" title="Logout">Logout</button>
                    </div>
                </div>
                <!-- Search Bar -->
                <div class="wa-search-bar">
                    <input type="text" placeholder="Search or start new chat" id="chat-search-input">
                </div>
                <!-- Chat List -->
                <div class="wa-chat-list" id="wa-chat-list">
                    <div class="wa-loading">Loading chats...</div>
                </div>
            </div>

            <!-- Chat Area (Right) -->
            <div class="wa-chat-area" id="wa-chat-area">
                <!-- Welcome / Empty State -->
                <div class="wa-empty-state" id="wa-empty-state">
                    <div class="wa-empty-content">
                        <h2>WhatsApp Web</h2>
                        <div id="wa-connection-status" class="status-indicator">Connecting...</div>
                        <p>Send and receive messages without keeping your phone online.</p>
                        
                        <!-- QR Code Section (Only shown when needed) -->
                        <div id="wa-qr-wrapper" style="display:none; margin-top: 20px;">
                            <img id="wa-qr-image" style="width: 250px; height: 250px; border: 4px solid #fff; box-shadow: 0 4px 8px rgba(0,0,0,0.1);"/>
                             <p>Scan this code to link your device</p>
                        </div>
                    </div>
                </div>

                <!-- Active Chat View -->
                <div class="wa-active-chat" id="wa-active-chat" style="display:none;">
                    <div class="wa-chat-header" id="active-chat-header">
                        <div class="wa-avatar" id="active-chat-avatar"></div>
                        <div class="wa-chat-info">
                            <h4 id="active-chat-name">User Name</h4>
                            <span id="active-chat-subtitle"></span>
                        </div>
                    </div>
                    
                    <div class="wa-messages-container" id="wa-messages-container">
                        <!-- Messages Injected Here -->
                    </div>

                    <div class="wa-footer">
                        <input type="text" id="wa-message-input" placeholder="Type a message">
                        <button id="wa-send-btn">➤</button>
                    </div>
                </div>
            </div>
        </div>
    `;

    const styles = `
        <style>
            .wa-app-container {
                display: flex;
                height: calc(100vh - 120px); /* Adjust based on Frappe header */
                background: #f0f2f5;
                font-family: "Segoe UI", "Helvetica Neue", Helvetica, Arial, sans-serif;
                border: 1px solid #d1d7db;
                overflow: hidden;
            }

            /* Sidebar */
            .wa-sidebar {
                width: 30%;
                min-width: 300px;
                background: #fff;
                border-right: 1px solid #d1d7db;
                display: flex;
                flex-direction: column;
            }
            .wa-sidebar-header {
                padding: 10px 16px;
                background: #f0f2f5;
                display: flex;
                justify-content: space-between;
                align-items: center;
                height: 60px;
            }
            .wa-avatar {
                width: 40px;
                height: 40px;
                border-radius: 50%;
                background: #dfe5e7;
                display: flex;
                align-items: center;
                justify-content: center;
                font-weight: bold;
                color: #555;
                overflow: hidden;
            }
            .wa-search-bar {
                padding: 8px 14px;
                background: #fff;
                border-bottom: 1px solid #f0f2f5;
            }
            .wa-search-bar input {
                width: 100%;
                padding: 8px 12px;
                background: #f0f2f5;
                border: none;
                border-radius: 8px;
                outline: none;
            }
            
            .wa-chat-list {
                flex: 1;
                overflow-y: auto;
                background: #fff;
            }
            .wa-chat-item {
                display: flex;
                padding: 0 15px;
                height: 72px;
                align-items: center;
                cursor: pointer;
                border-bottom: 1px solid #f0f2f5;
            }
            .wa-chat-item:hover {
                background: #f5f6f6;
            }
            .wa-chat-item.active {
                background: #f0f2f5;
            }
            .wa-chat-item-content {
                flex: 1;
                padding-left: 15px;
                overflow: hidden;
            }
            .wa-chat-row-top {
                display: flex;
                justify-content: space-between;
                margin-bottom: 3px;
            }
            .wa-chat-name {
                color: #111b21;
                font-size: 16px;
                font-weight: 500;
            }
            .wa-chat-time {
                color: #667781;
                font-size: 12px;
            }
            .wa-chat-row-bottom {
                display: flex;
                justify-content: space-between;
            }
            .wa-chat-last-msg {
                color: #667781;
                font-size: 14px;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
                max-width: 90%;
            }
            .wa-unread-badge {
                background: #25D366;
                color: #fff;
                border-radius: 50%;
                padding: 0 6px;
                font-size: 12px;
                min-width: 20px;
                text-align: center;
            }

            /* Main Chat Area */
            .wa-chat-area {
                flex: 1;
                background: #efeae2; /* WhatsApp default bg color */
                background-image: url("https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png");
                background-repeat: repeat;
                display: flex;
                flex-direction: column;
                position: relative;
            }

            .wa-empty-state {
                flex: 1;
                display: flex;
                flex-direction: column;
                justify-content: center;
                align-items: center;
                text-align: center;
                color: #41525d;
                border-bottom: 6px solid #25D366;
            }
            .wa-empty-content h2 {
                font-weight: 300;
                color: #41525d;
            }

            .wa-active-chat {
                display: flex;
                flex-direction: column;
                height: 100%;
            }
            .wa-chat-header {
                height: 60px;
                background: #f0f2f5;
                padding: 0 16px;
                display: flex;
                align-items: center;
                border-bottom: 1px solid #d1d7db;
            }
            .wa-chat-info {
                margin-left: 15px;
            }
            .wa-chat-info h4 {
                margin: 0;
                font-size: 16px;
                line-height: 1.2;
            }
            
            .wa-messages-container {
                flex: 1;
                padding: 20px 40px;
                overflow-y: auto;
                display: flex;
                flex-direction: column;
            }
            
            /* Message Bubbles */
            .wa-msg {
                max-width: 65%;
                padding: 6px 7px 8px 9px;
                border-radius: 7.5px;
                margin-bottom: 10px;
                position: relative;
                font-size: 14.2px;
                line-height: 19px;
                color: #111b21;
                box-shadow: 0 1px 0.5px rgba(11,20,26,.13);
            }
            .wa-msg-in {
                background: #fff;
                align-self: flex-start;
                border-top-left-radius: 0;
            }
            .wa-msg-out {
                background: #d9fdd3;
                align-self: flex-end;
                border-top-right-radius: 0;
            }
            .wa-msg-meta {
                float: right;
                margin-left: 10px;
                margin-top: 4px;
                font-size: 11px;
                color: #667781;
            }
            
            /* Footer */
            .wa-footer {
                height: 62px;
                background: #f0f2f5;
                padding: 5px 10px;
                display: flex;
                align-items: center;
            }
            .wa-footer input {
                flex: 1;
                padding: 9px 12px;
                border-radius: 8px;
                border: 1px solid #fff;
                background: #fff;
                font-size: 15px;
                margin: 0 10px;
            }
            .wa-footer button {
                background: transparent;
                border: none;
                font-size: 24px;
                color: #54656f;
                cursor: pointer;
            }

            .status-indicator {
                font-size: 14px;
                margin: 10px 0;
                font-weight: bold;
            }
            .wa-loading {
                padding: 20px;
                text-align: center;
                color: #666;
            }
        </style>
    `;

    $body.append(appLayout);
    $('head').append(styles);

    // --- LOGIC ---
    let activeChatId = null;
    let chatsData = [];

    // Connection
    // Connection Strategy:
    // 1. Localhost: Connect directly to Port 3000
    // 2. Production: Connect to current origin (https://site.com) with path /whatsapp.io
    //    (Nginx must reverse-proxy /whatsapp.io -> localhost:3000)

    let socketUrl;
    let socketOptions = {
        path: '/whatsapp.io',
        transports: ['websocket', 'polling']
    };

    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
        socketUrl = 'http://localhost:3000';
    } else {
        // Production: Use current protocol/host (no port 3000 needed for client)
        socketUrl = window.location.origin;
        socketOptions.secure = true;
        socketOptions.rejectUnauthorized = false;
    }

    console.log(`Connecting to WhatsApp Service at ${socketUrl} (Path: /whatsapp.io)`);

    const socket = io(socketUrl, socketOptions);

    // Initial State
    updateConnectionStatus('Connecting to WhatsApp Service...');

    // Socket Events
    socket.on('connect', () => {
        console.log('Connected');
        updateConnectionStatus('Connected to Backend. Waiting for WhatsApp...');
    });

    socket.on('status', (data) => {
        handleStatus(data);
    });

    socket.on('chats_list', (chats) => {
        console.log('Received Chats:', chats.length);
        chatsData = chats;
        renderChatList(chats);
    });

    socket.on('chat_history', (data) => {
        if (activeChatId === data.chatId) {
            renderMessages(data.messages);
        }
    });

    socket.on('new_message', (msg) => {
        // Find chat and move to top
        handleNewMessage(msg);
    });

    socket.on('message', (msg) => {
        // Use generic handler to avoid duplicates if both events fire
        const chatId = msg.to;
        // Fallback or debug
    });

    socket.on('message_error', (data) => {
        frappe.msgprint({
            title: 'Message Failed',
            message: `Could not send message: ${data.error}`,
            indicator: 'red'
        });
        console.error('Message Send Error:', data);
    });

    // Event Listeners
    $('#btn-logout').on('click', () => {
        frappe.confirm('Log out from WhatsApp? This will restart the service.', () => {
            // 1. Emit socket logout (Best effort)
            socket.emit('logout');

            // 2. Call server to kill process (Force restart)
            frappe.call({
                method: 'nexovate.utils.restart_whatsapp_service',
                callback: function (r) {
                    frappe.show_alert({ message: 'Service Restarting...', indicator: 'orange' });
                    setTimeout(() => {
                        window.location.reload();
                    }, 3000);
                }
            });
        });
    });

    $('#btn-refresh-chats').on('click', () => {
        socket.emit('fetch_chats');
        $('#wa-chat-list').html('<div class="wa-loading">Refreshing...</div>');
    });

    $('#wa-send-btn').on('click', sendMessage);
    $('#wa-message-input').on('keypress', (e) => {
        if (e.which === 13) sendMessage();
    });

    // --- Functions ---

    function updateConnectionStatus(msg) {
        $('#wa-connection-status').text(msg);
    }

    function handleStatus(data) {
        const $qr = $('#wa-qr-wrapper');
        const $status = $('#wa-connection-status');

        switch (data.status) {
            case 'INITIALIZING':
                $status.text('Initializing WhatsApp...');
                $qr.hide();
                // Show a spinner in the empty area?
                $('#wa-qr-image').attr('src', '');
                break;
            case 'CONNECTED':
                $status.text('Connected as ' + (data.user || 'User'));
                $qr.hide();
                // Fetch chats immediately on connect
                socket.emit('fetch_chats');
                break;
            case 'QR_READY':
                $status.text('Scan QR Code to Link Device');
                $qr.show();
                if (data.qr) $('#wa-qr-image').attr('src', data.qr);
                // Clear loading state
                $('#wa-chat-list').html('<div class="wa-loading" style="padding:20px; text-align:center;">Please link device first.</div>');
                break;
            case 'DISCONNECTED':
                $status.text('Disconnected');
                $qr.show();
                break;
            default:
                $status.text(data.status);
        }
    }

    function renderChatList(chats) {
        const $list = $('#wa-chat-list').empty();

        if (chats.length === 0) {
            $list.html('<div class="wa-loading">No chats found.</div>');
            return;
        }

        chats.forEach(chat => {
            const time = chat.timestamp ? new Date(chat.timestamp * 1000).toLocaleDateString() : '';
            const html = `
                <div class="wa-chat-item" data-id="${chat.id}">
                    <div class="wa-avatar">${chat.name.charAt(0)}</div>
                    <div class="wa-chat-item-content">
                        <div class="wa-chat-row-top">
                            <span class="wa-chat-name" title="${chat.name}">${chat.name}</span>
                            <span class="wa-chat-time">${time}</span>
                        </div>
                        <div class="wa-chat-row-bottom">
                            <span class="wa-chat-last-msg">${chat.lastMessage || ''}</span>
                            ${chat.unreadCount > 0 ? `<span class="wa-unread-badge">${chat.unreadCount}</span>` : ''}
                        </div>
                    </div>
                </div>
            `;
            $list.append(html);
        });

        // Click Handler
        $('.wa-chat-item').on('click', function () {
            const chatId = $(this).data('id');
            setActiveChat(chatId);
        });
    }

    function setActiveChat(chatId) {
        activeChatId = chatId;
        const chat = chatsData.find(c => c.id === chatId);

        // Highlight in sidebar
        $('.wa-chat-item').removeClass('active');
        $(`.wa-chat-item[data-id="${chatId}"]`).addClass('active');

        // Show Chat Area
        $('#wa-empty-state').hide();
        $('#wa-active-chat').show();

        // Update Header
        if (chat) {
            $('#active-chat-name').text(chat.name);
            $('#active-chat-avatar').text(chat.name.charAt(0));
        }

        // Clear and Fetch Messages
        $('#wa-messages-container').html('<div class="wa-loading">Loading messages...</div>');
        socket.emit('fetch_messages', chatId);
    }

    function renderMessages(messages) {
        const $container = $('#wa-messages-container').empty();

        // WhatsApp messages usually come newest first from fetch, or we need to sort.
        // Assuming backend sends them sorted by time ascending (oldest -> newest).
        // If not, sort:
        messages.sort((a, b) => a.timestamp - b.timestamp);

        messages.forEach(msg => {
            appendMessageToUI(msg);
        });

        scrollToBottom();
    }

    socket.on('message_status', (data) => {
        // Find message by ID and update tick
        // Since we don't have IDs on DOM elements easily, let's fix that.
        // We need to add data-msg-id to the message bubble.
        const $msg = $(`.wa-msg[data-msg-id="${data.messageId}"]`);
        if ($msg.length) {
            updateTick($msg.find('.wa-tick'), data.ack);
        }
    });

    function appendMessageToUI(msg) {
        const isOut = msg.fromMe;
        const time = new Date(msg.timestamp * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const authorName = !isOut && msg.pushname ? `<div style="font-size:10px; color: orange; margin-bottom: 2px;">${msg.pushname}</div>` : '';

        let tickHtml = '';
        if (isOut) {
            tickHtml = getTickIcon(msg.ack);
        }

        const html = `
            <div class="wa-msg ${isOut ? 'wa-msg-out' : 'wa-msg-in'}" data-msg-id="${msg.id || ''}">
                ${authorName}
                <span class="wa-msg-text">${msg.body}</span>
                <span class="wa-msg-meta">
                    ${time}
                    <span class="wa-tick">${tickHtml}</span>
                </span>
            </div>
        `;
        $('#wa-messages-container').append(html);
    }

    function getTickIcon(ack) {
        // ack: 1=Sent, 2=Received, 3=Read
        let color = '#aaa'; // Grey
        let icon = '✓';

        if (ack >= 2) icon = '✓✓';
        if (ack >= 3) color = '#53bdeb'; // Blue

        // Allow undefined ack (pending)
        if (!ack) icon = '🕒';

        return `<span style="color: ${color}; margin-left: 4px; font-weight: bold;">${icon}</span>`;
    }

    function updateTick($el, ack) {
        $el.html(getTickIcon(ack));
    }

    function handleNewMessage(msg) {
        // If this message belongs to active chat, append it
        if (activeChatId === msg.chatId || activeChatId === msg.from || activeChatId === msg.to) {
            // Check if active chat matches
            // NOTE: Messages from me: chatId comes from my target. Messages to me: chatId comes from remote.
            // Simplified check:
            const isActive = (msg.chatId === activeChatId) || (msg.from === activeChatId && !msg.fromMe);
            if (isActive) {
                appendMessageToUI(msg);
                scrollToBottom();
            }
        }

        // Refresh chat list (or manually update top item)
        // For now, simpler to just re-fetch list to keep order correct
        socket.emit('fetch_chats');
    }

    function sendMessage() {
        if (!activeChatId) return;
        const text = $('#wa-message-input').val().trim();
        if (!text) return;

        $('#wa-message-input').val('');

        // Immediate UI update (Optimistic)
        appendMessageToUI({
            fromMe: true,
            body: text,
            timestamp: Date.now() / 1000
        });
        scrollToBottom();

        // Send to backend
        console.log('Sending message to', activeChatId, text);
        socket.emit('send_message', {
            chatId: activeChatId,
            message: text
        });
    }

    function scrollToBottom() {
        const container = document.getElementById('wa-messages-container');
        if (container) container.scrollTop = container.scrollHeight;
    }
}
