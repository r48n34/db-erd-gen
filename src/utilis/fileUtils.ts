export function readJsonFromFile(file: File): Promise<string> {
    return new Promise( (rec) => {
        try { 
            let reader = new FileReader();
            
            reader.onload = function() {
                rec(reader.result as string)
            }

            // Without these handlers a failed read would leave the promise pending forever
            reader.onerror = function() {
                rec("")
            }

            reader.onabort = function() {
                rec("")
            }
            
            reader.readAsText(file); 
        } 
        catch (error) {
            rec("")
        } 
    })
}
