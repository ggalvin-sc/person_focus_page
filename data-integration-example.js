/**
 * Data Integration Example
 * Shows how to integrate the person dashboard with your CSV data structure
 */

// Example of how to load your CSV data into the person dashboard
class DataIntegration {
    constructor() {
        this.csvFields = [
            'BegBates', 'EndBates', 'BegAttach', 'EndAttach', 'Custodian', 'DuplicateCustodian',
            'From', 'To', 'CC', 'BCC', 'Subject', 'DateSent', 'FileName', 'FileType',
            'FileExtension', 'ESIType', 'FileName', 'DeDuplicatedPath', 'DateCreated',
            'DateLastModified', 'Title', 'author', 'Confidentiality', 'Hash',
            'nativelink', 'FullText', 'EndAttach_Left', 'column_history'
        ];
    }

    /**
     * Parse CSV file content into JavaScript objects
     * @param {string} csvContent - Raw CSV file content
     * @returns {Array} Array of document objects
     */
    parseCsvData(csvContent) {
        const lines = csvContent.split('\n');
        const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));

        return lines.slice(1)
            .filter(line => line.trim()) // Remove empty lines
            .map(line => {
                const values = this.parseCsvLine(line);
                const obj = {};

                headers.forEach((header, index) => {
                    obj[header] = values[index] || '';
                });

                return obj;
            });
    }

    /**
     * Parse a single CSV line, handling quoted values with commas
     * @param {string} line - Single CSV line
     * @returns {Array} Array of field values
     */
    parseCsvLine(line) {
        const result = [];
        let current = '';
        let inQuotes = false;

        for (let i = 0; i < line.length; i++) {
            const char = line[i];

            if (char === '"') {
                inQuotes = !inQuotes;
            } else if (char === ',' && !inQuotes) {
                result.push(current.trim());
                current = '';
            } else {
                current += char;
            }
        }

        result.push(current.trim());
        return result;
    }

    /**
     * Load CSV file and initialize person dashboard
     * @param {File} file - File input from user
     * @param {string} personIdentifier - Person to focus on
     */
    async loadCsvFile(file, personIdentifier) {
        try {
            const csvContent = await this.readFileAsText(file);
            const parsedData = this.parseCsvData(csvContent);

            // Validate data structure
            if (!this.validateDataStructure(parsedData)) {
                throw new Error('Invalid CSV data structure');
            }

            // Load into dashboard
            if (window.personDashboard) {
                window.personDashboard.loadPersonData(parsedData, personIdentifier);
            } else {
                console.error('Person dashboard not initialized');
            }

        } catch (error) {
            console.error('Error loading CSV file:', error);
            alert('Error loading CSV file: ' + error.message);
        }
    }

    /**
     * Read file as text
     * @param {File} file - File to read
     * @returns {Promise<string>} File content as text
     */
    readFileAsText(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.onerror = (e) => reject(new Error('File reading error'));
            reader.readAsText(file);
        });
    }

    /**
     * Validate that the parsed data has the expected structure
     * @param {Array} data - Parsed CSV data
     * @returns {boolean} True if valid
     */
    validateDataStructure(data) {
        if (!Array.isArray(data) || data.length === 0) {
            return false;
        }

        const firstRow = data[0];
        const requiredFields = ['Custodian', 'From', 'Subject', 'DateSent', 'FileName'];

        return requiredFields.some(field => firstRow.hasOwnProperty(field));
    }

    /**
     * Get list of unique custodians/people from the data
     * @param {Array} data - Parsed CSV data
     * @returns {Array} Array of unique person identifiers
     */
    getUniquePersons(data) {
        const persons = new Set();

        data.forEach(row => {
            if (row.Custodian) persons.add(row.Custodian);
            if (row.From) persons.add(row.From);
            if (row.To) persons.add(row.To);
            if (row.author) persons.add(row.author);

            // Parse CC and BCC fields if they contain multiple emails
            if (row.CC) {
                row.CC.split(',').forEach(email => {
                    const trimmed = email.trim();
                    if (trimmed) persons.add(trimmed);
                });
            }

            if (row.BCC) {
                row.BCC.split(',').forEach(email => {
                    const trimmed = email.trim();
                    if (trimmed) persons.add(trimmed);
                });
            }
        });

        return Array.from(persons).sort();
    }

    /**
     * Create a file input interface for CSV upload
     */
    createFileUploadInterface() {
        const container = document.createElement('div');
        container.style.cssText = `
            position: fixed;
            top: 20px;
            left: 20px;
            background: white;
            padding: 20px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            z-index: 1000;
            min-width: 300px;
        `;

        container.innerHTML = `
            <h3 style="margin: 0 0 16px 0; color: #333;">Load CSV Data</h3>
            <div style="margin-bottom: 16px;">
                <label for="csvFile" style="display: block; margin-bottom: 8px; font-weight: 500;">Select CSV File:</label>
                <input type="file" id="csvFile" accept=".csv" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px;">
            </div>
            <div style="margin-bottom: 16px;">
                <label for="personSelect" style="display: block; margin-bottom: 8px; font-weight: 500;">Select Person:</label>
                <select id="personSelect" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px;">
                    <option value="">First load a CSV file...</option>
                </select>
            </div>
            <div style="display: flex; gap: 8px;">
                <button id="loadData" style="flex: 1; padding: 10px; background: #1210b4; color: white; border: none; border-radius: 4px; cursor: pointer;">Load Dashboard</button>
                <button id="closeUpload" style="padding: 10px; background: #6b7280; color: white; border: none; border-radius: 4px; cursor: pointer;">Close</button>
            </div>
        `;

        document.body.appendChild(container);

        // Event listeners
        const fileInput = container.querySelector('#csvFile');
        const personSelect = container.querySelector('#personSelect');
        const loadButton = container.querySelector('#loadData');
        const closeButton = container.querySelector('#closeUpload');

        let currentData = null;

        fileInput.addEventListener('change', async (e) => {
            const file = e.target.files[0];
            if (!file) return;

            try {
                const csvContent = await this.readFileAsText(file);
                currentData = this.parseCsvData(csvContent);

                if (!this.validateDataStructure(currentData)) {
                    throw new Error('Invalid CSV data structure');
                }

                const persons = this.getUniquePersons(currentData);

                personSelect.innerHTML = '<option value="">Select a person...</option>' +
                    persons.map(person => `<option value="${person}">${person}</option>`).join('');

                personSelect.disabled = false;

            } catch (error) {
                alert('Error processing CSV file: ' + error.message);
            }
        });

        loadButton.addEventListener('click', () => {
            const selectedPerson = personSelect.value;

            if (!currentData || !selectedPerson) {
                alert('Please select a CSV file and person first.');
                return;
            }

            if (window.personDashboard) {
                window.personDashboard.loadPersonData(currentData, selectedPerson);
                container.remove();
            } else {
                alert('Person dashboard not initialized. Please refresh the page.');
            }
        });

        closeButton.addEventListener('click', () => {
            container.remove();
        });
    }
}

// Initialize data integration when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.dataIntegration = new DataIntegration();

    // Add keyboard shortcut to open file upload (Ctrl+U)
    document.addEventListener('keydown', (e) => {
        if (e.ctrlKey && e.key === 'u') {
            e.preventDefault();
            window.dataIntegration.createFileUploadInterface();
        }
    });

    // Add button to navigation for file upload
    setTimeout(() => {
        const navActions = document.querySelector('.nav-actions');
        if (navActions) {
            const uploadBtn = document.createElement('button');
            uploadBtn.className = 'btn btn-secondary';
            uploadBtn.innerHTML = `
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                    <path d="M21 15V19C21 19.5304 20.7893 20.0391 20.4142 20.4142C20.0391 20.7893 19.5304 21 19 21H5C4.46957 21 3.96086 20.7893 3.58579 20.4142C3.21071 20.0391 3 19.5304 3 19V15M17 8L12 3L7 8M12 3V15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                </svg>
                Load CSV Data
            `;
            uploadBtn.addEventListener('click', () => {
                window.dataIntegration.createFileUploadInterface();
            });
            navActions.appendChild(uploadBtn);
        }
    }, 1000);
});

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = DataIntegration;
}