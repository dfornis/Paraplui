load().catch(e=>{$('#main').textContent=tr('The plan could not be read. {0} Restart the app and try again.',e.message)});
