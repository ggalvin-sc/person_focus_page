/**
 * Person Focus Dashboard - Main JavaScript
 * Processes legal document data and creates person-focused views
 */

class PersonDashboard {
    constructor() {
        this.personData = null;
        this.documentsData = [];
        this.emailsData = [];
        this.currentPerson = null;

        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadSampleData(); // For demonstration purposes
    }

    setupEventListeners() {
        // Search functionality
        const searchInput = document.querySelector('.search-input');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.handleSearch(e.target.value);
            });
        }

        // Notes saving
        const saveNotesBtn = document.querySelector('.notes-section .btn-primary');
        if (saveNotesBtn) {
            saveNotesBtn.addEventListener('click', () => {
                this.saveNotes();
            });
        }

        // Action buttons
        this.setupActionButtons();
    }

    setupActionButtons() {
        const actionButtons = document.querySelectorAll('.action-btn');
        actionButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const action = e.currentTarget.textContent.trim();
                this.handleAction(action);
            });
        });
    }

    /**
     * Process CSV data structure into person-focused view
     * Expected fields: BegBates,EndBates,BegAttach,EndAttach,Custodian,DuplicateCustodian,
     * From,To,CC,BCC,Subject,DateSent,FileName,FileType,FileExtension,ESIType,
     * FileName,DeDuplicatedPath,DateCreated,DateLastModified,Title,author,
     * Confidentiality,Hash,nativelink,FullText,EndAttach_Left,column_history
     */
    processDataForPerson(csvData, personIdentifier) {
        if (!csvData || !Array.isArray(csvData)) {
            console.error('Invalid CSV data provided');
            return null;
        }

        // Filter data for the specific person
        const personDocuments = csvData.filter(row => {
            return (
                row.Custodian === personIdentifier ||
                row.From === personIdentifier ||
                row.To === personIdentifier ||
                row.CC === personIdentifier ||
                row.BCC === personIdentifier ||
                row.author === personIdentifier
            );
        });

        // Separate emails from documents
        const emails = personDocuments.filter(doc =>
            doc.FileType === 'MSG' ||
            doc.FileExtension === '.msg' ||
            doc.ESIType === 'Email'
        );

        const documents = personDocuments.filter(doc =>
            doc.FileType !== 'MSG' &&
            doc.FileExtension !== '.msg' &&
            doc.ESIType !== 'Email'
        );

        // Calculate attachments
        const attachments = personDocuments.filter(doc =>
            doc.BegAttach && doc.EndAttach && doc.BegAttach !== doc.EndAttach
        );

        // Determine date range
        const dates = personDocuments
            .map(doc => new Date(doc.DateCreated || doc.DateSent || doc.DateLastModified))
            .filter(date => !isNaN(date));

        const dateRange = dates.length > 0 ? {
            start: new Date(Math.min(...dates)),
            end: new Date(Math.max(...dates))
        } : null;

        // Calculate priority scoring
        const priorityScoring = this.calculatePriorityScoring(personDocuments);

        return {
            person: personIdentifier,
            stats: {
                totalDocuments: documents.length,
                totalEmails: emails.length,
                totalAttachments: attachments.length,
                dateRange: dateRange ? `${dateRange.start.getFullYear()}-${dateRange.end.getFullYear()}` : 'N/A'
            },
            documents: documents,
            emails: emails,
            attachments: attachments,
            priorityScoring: priorityScoring,
            allData: personDocuments
        };
    }

    calculatePriorityScoring(documents) {
        const scoring = {
            hot: [],
            medium: [],
            cold: []
        };

        documents.forEach(doc => {
            const score = this.calculateDocumentScore(doc);

            if (score >= 80) {
                scoring.hot.push({...doc, score});
            } else if (score >= 50) {
                scoring.medium.push({...doc, score});
            } else {
                scoring.cold.push({...doc, score});
            }
        });

        return scoring;
    }

    calculateDocumentScore(doc) {
        let score = 0;

        // Base score
        score += 20;

        // Confidentiality scoring
        if (doc.Confidentiality) {
            const conf = doc.Confidentiality.toLowerCase();
            if (conf.includes('confidential') || conf.includes('privileged')) {
                score += 30;
            } else if (conf.includes('restricted')) {
                score += 20;
            }
        }

        // File type scoring
        if (doc.FileType) {
            const type = doc.FileType.toLowerCase();
            if (type.includes('board') || type.includes('executive') || type.includes('legal')) {
                score += 25;
            } else if (type.includes('contract') || type.includes('agreement')) {
                score += 20;
            }
        }

        // Subject/Title keywords scoring
        const text = `${doc.Subject || ''} ${doc.Title || ''} ${doc.FileName || ''}`.toLowerCase();
        const highPriorityKeywords = ['acquisition', 'merger', 'board', 'executive', 'legal', 'confidential', 'settlement', 'litigation'];
        const mediumPriorityKeywords = ['contract', 'agreement', 'financial', 'strategic', 'meeting'];

        highPriorityKeywords.forEach(keyword => {
            if (text.includes(keyword)) score += 15;
        });

        mediumPriorityKeywords.forEach(keyword => {
            if (text.includes(keyword)) score += 10;
        });

        // Recency scoring
        const docDate = new Date(doc.DateCreated || doc.DateSent || doc.DateLastModified);
        if (!isNaN(docDate)) {
            const daysSince = (new Date() - docDate) / (1000 * 60 * 60 * 24);
            if (daysSince < 365) {
                score += 15;
            } else if (daysSince < 1095) {
                score += 10;
            }
        }

        return Math.min(score, 100);
    }

    renderPersonDashboard(personData) {
        if (!personData) {
            console.error('No person data to render');
            return;
        }

        this.currentPerson = personData;

        // Update person header
        this.updatePersonHeader(personData);

        // Update statistics
        this.updateStatistics(personData.stats);

        // Update priority scoring
        this.updatePriorityScoring(personData.priorityScoring);

        // Update questions (sample data)
        this.updateReviewQuestions();

        // Update notes history (sample data)
        this.updateNotesHistory();

        // Update activity timeline
        this.updateActivityTimeline(personData);
    }

    updatePersonHeader(personData) {
        const personName = document.getElementById('personName');
        const personTitle = document.getElementById('personTitle');
        const custodianId = document.getElementById('custodianId');
        const lastReviewDate = document.getElementById('lastReviewDate');

        if (personName) personName.textContent = personData.person || 'Unknown Person';
        if (personTitle) personTitle.textContent = 'Document Custodian'; // Could be derived from data
        if (custodianId) custodianId.textContent = `Custodian ID: ${this.generateCustodianId(personData.person)}`;
        if (lastReviewDate) lastReviewDate.textContent = this.getLastReviewDate();
    }

    updateStatistics(stats) {
        const totalDocs = document.getElementById('totalDocs');
        const totalEmails = document.getElementById('totalEmails');
        const totalAttachments = document.getElementById('totalAttachments');
        const dateRange = document.getElementById('dateRange');

        if (totalDocs) totalDocs.textContent = stats.totalDocuments.toLocaleString();
        if (totalEmails) totalEmails.textContent = stats.totalEmails.toLocaleString();
        if (totalAttachments) totalAttachments.textContent = stats.totalAttachments.toLocaleString();
        if (dateRange) dateRange.textContent = stats.dateRange;
    }

    updatePriorityScoring(priorityScoring) {
        const hotCount = document.getElementById('hotCount');
        const mediumCount = document.getElementById('mediumCount');
        const coldCount = document.getElementById('coldCount');

        if (hotCount) hotCount.textContent = priorityScoring.hot.length;
        if (mediumCount) mediumCount.textContent = priorityScoring.medium.length;
        if (coldCount) coldCount.textContent = priorityScoring.cold.length;

        // Render document lists
        this.renderDocumentList('hotDocuments', priorityScoring.hot.slice(0, 5));
        this.renderDocumentList('mediumDocuments', priorityScoring.medium.slice(0, 3));

        // For cold documents, just show summary text
        const coldDocuments = document.getElementById('coldDocuments');
        if (coldDocuments) {
            coldDocuments.innerHTML = '<p class="document-summary">Routine correspondence and administrative documents</p>';
        }
    }

    renderDocumentList(containerId, documents) {
        const container = document.getElementById(containerId);
        if (!container) return;

        if (documents.length === 0) {
            container.innerHTML = '<p class="no-documents">No documents in this category</p>';
            return;
        }

        const documentsHtml = documents.map(doc => `
            <div class="document-item">
                <div class="document-info">
                    <div class="document-title">${this.sanitizeHtml(doc.Title || doc.Subject || doc.FileName || 'Untitled Document')}</div>
                    <div class="document-type">
                        ${this.sanitizeHtml(doc.FileType || doc.FileExtension || 'Unknown')}
                    </div>
                </div>
            </div>
        `).join('');

        container.innerHTML = documentsHtml;
    }

    updateReviewQuestions() {
        const questionsList = document.getElementById('questionsList');
        if (!questionsList) return;

        const sampleQuestions = [
            {
                title: 'Knowledge of Strategic Communications',
                text: 'What was your involvement in the strategic communications mentioned in the recent documents?',
                priority: 'high',
                status: 'pending'
            },
            {
                title: 'Communication with External Parties',
                text: 'Can you explain the context of your communications with external parties during the specified time period?',
                priority: 'medium',
                status: 'answered'
            }
        ];

        const questionsHtml = sampleQuestions.map(question => `
            <div class="question-item">
                <div class="question-title">${this.sanitizeHtml(question.title)}</div>
                <div class="question-text">${this.sanitizeHtml(question.text)}</div>
                <div class="question-meta">
                    <span class="question-priority ${question.priority}">Priority: ${question.priority}</span>
                    <span class="question-status ${question.status}">Status: ${question.status}</span>
                </div>
            </div>
        `).join('');

        questionsList.innerHTML = questionsHtml;
    }

    updateNotesHistory() {
        const notesHistory = document.getElementById('notesHistory');
        if (!notesHistory) return;

        const sampleNotes = [
            {
                date: 'March 15, 2024',
                text: 'Key witness for acquisition timeline. Has direct knowledge of board discussions.',
                author: 'Sarah Johnson'
            },
            {
                date: 'March 10, 2024',
                text: 'Cooperative during initial interview. Provided helpful context on operational changes.',
                author: 'Mike Chen'
            }
        ];

        const notesHtml = sampleNotes.map(note => `
            <div class="note-item">
                <div class="note-date">${this.sanitizeHtml(note.date)}</div>
                <div class="note-text">${this.sanitizeHtml(note.text)}</div>
                <div class="note-author">Added by ${this.sanitizeHtml(note.author)}</div>
            </div>
        `).join('');

        notesHistory.innerHTML = notesHtml;
    }

    updateActivityTimeline(personData) {
        const timeline = document.getElementById('activityTimeline');
        if (!timeline) return;

        const timelineEvents = [
            {
                title: 'Profile Created',
                date: 'March 1, 2024'
            },
            {
                title: 'Documents Indexed',
                date: 'March 5, 2024'
            },
            {
                title: 'Priority Scoring Complete',
                date: 'March 12, 2024'
            }
        ];

        const timelineHtml = timelineEvents.map(event => `
            <div class="timeline-item">
                <div class="timeline-content">
                    <div class="timeline-title">${this.sanitizeHtml(event.title)}</div>
                    <div class="timeline-date">${this.sanitizeHtml(event.date)}</div>
                </div>
            </div>
        `).join('');

        timeline.innerHTML = timelineHtml;
    }

    saveNotes() {
        const textarea = document.getElementById('notesTextarea');
        if (!textarea || !textarea.value.trim()) {
            alert('Please enter a note before saving.');
            return;
        }

        const noteText = textarea.value.trim();
        const currentDate = new Date().toLocaleDateString();
        const currentUser = 'Current User'; // This would come from authentication

        // Add to notes history
        const notesHistory = document.getElementById('notesHistory');
        if (notesHistory) {
            const newNoteHtml = `
                <div class="note-item">
                    <div class="note-date">${currentDate}</div>
                    <div class="note-text">${this.sanitizeHtml(noteText)}</div>
                    <div class="note-author">Added by ${currentUser}</div>
                </div>
            `;
            notesHistory.insertAdjacentHTML('afterbegin', newNoteHtml);
        }

        // Clear textarea
        textarea.value = '';

        // Show success message
        this.showSuccessMessage('Note saved successfully!');
    }

    handleAction(action) {
        switch(action) {
            case 'Export Documents':
                this.exportDocuments();
                break;
            case 'Mark for Review':
                this.markForReview();
                break;
            case 'Share Profile':
                this.shareProfile();
                break;
            case 'Generate Report':
                this.generateReport();
                break;
            default:
                console.log('Unknown action:', action);
        }
    }

    exportDocuments() {
        if (!this.currentPerson) {
            alert('No person data available for export.');
            return;
        }

        // Create CSV export
        const csvData = this.createCsvExport(this.currentPerson.allData);
        this.downloadCsv(csvData, `${this.currentPerson.person}_documents.csv`);
        this.showSuccessMessage('Documents exported successfully!');
    }

    createCsvExport(data) {
        if (!data || data.length === 0) return '';

        const headers = Object.keys(data[0]);
        const csvContent = [
            headers.join(','),
            ...data.map(row => headers.map(header =>
                `"${(row[header] || '').toString().replace(/"/g, '""')}"`
            ).join(','))
        ].join('\n');

        return csvContent;
    }

    downloadCsv(csvContent, filename) {
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');

        if (link.download !== undefined) {
            const url = URL.createObjectURL(blob);
            link.setAttribute('href', url);
            link.setAttribute('download', filename);
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    }

    markForReview() {
        this.showSuccessMessage('Person marked for review!');
    }

    shareProfile() {
        if (navigator.share) {
            navigator.share({
                title: `${this.currentPerson?.person} - Legal Review Profile`,
                text: 'Legal review profile for document analysis',
                url: window.location.href
            });
        } else {
            // Fallback: copy to clipboard
            navigator.clipboard.writeText(window.location.href).then(() => {
                this.showSuccessMessage('Profile link copied to clipboard!');
            });
        }
    }

    generateReport() {
        this.showSuccessMessage('Report generation started. You will be notified when complete.');
    }

    handleSearch(query) {
        if (!query.trim() || !this.currentPerson) return;

        const searchResults = this.searchDocuments(query, this.currentPerson.allData);
        this.displaySearchResults(searchResults);
    }

    searchDocuments(query, documents) {
        const normalizedQuery = query.toLowerCase();

        return documents.filter(doc => {
            const searchableText = `
                ${doc.Subject || ''}
                ${doc.Title || ''}
                ${doc.FileName || ''}
                ${doc.From || ''}
                ${doc.To || ''}
                ${doc.FullText || ''}
            `.toLowerCase();

            return searchableText.includes(normalizedQuery);
        });
    }

    displaySearchResults(results) {
        // This would typically open a search results modal or update a results panel
        console.log('Search results:', results);
    }

    showSuccessMessage(message) {
        // Create a simple toast notification
        const toast = document.createElement('div');
        toast.className = 'toast success';
        toast.textContent = message;
        toast.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: var(--success-green);
            color: white;
            padding: 12px 20px;
            border-radius: 6px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            z-index: 1000;
            opacity: 0;
            transform: translateY(-20px);
            transition: all 0.3s ease;
        `;

        document.body.appendChild(toast);

        // Animate in
        requestAnimationFrame(() => {
            toast.style.opacity = '1';
            toast.style.transform = 'translateY(0)';
        });

        // Remove after 3 seconds
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateY(-20px)';
            setTimeout(() => {
                document.body.removeChild(toast);
            }, 300);
        }, 3000);
    }

    generateCustodianId(personName) {
        const year = new Date().getFullYear();
        const hash = this.simpleHash(personName);
        return `CUST-${year}-${hash.toString().padStart(3, '0')}`;
    }

    simpleHash(str) {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convert to 32-bit integer
        }
        return Math.abs(hash) % 1000;
    }

    getLastReviewDate() {
        // This would typically come from the database
        return 'March 15, 2024';
    }

    sanitizeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    // Sample data for demonstration
    loadSampleData() {
        const sampleCsvData = [
            {
                BegBates: 'CASE001',
                EndBates: 'CASE001',
                Custodian: 'John Mitchell',
                From: 'john.mitchell@company.com',
                To: 'board@company.com',
                Subject: 'Q4 Strategic Acquisition Discussion',
                DateSent: '2024-03-01',
                FileName: 'Board_Meeting_Q4_2023.pdf',
                FileType: 'PDF',
                FileExtension: '.pdf',
                ESIType: 'Document',
                Title: 'Board Meeting Minutes - Q4 2023',
                author: 'John Mitchell',
                Confidentiality: 'Confidential',
                DateCreated: '2024-03-01'
            },
            {
                BegBates: 'CASE002',
                EndBates: 'CASE002',
                Custodian: 'John Mitchell',
                From: 'john.mitchell@company.com',
                To: 'legal@company.com',
                Subject: 'Re: Strategic Acquisition',
                DateSent: '2024-03-05',
                FileName: 'Email_Strategic_Acquisition.msg',
                FileType: 'MSG',
                FileExtension: '.msg',
                ESIType: 'Email',
                Title: 'Email: Re: Strategic Acquisition',
                author: 'John Mitchell',
                Confidentiality: 'Privileged',
                DateCreated: '2024-03-05'
            },
            {
                BegBates: 'CASE003',
                EndBates: 'CASE003',
                Custodian: 'John Mitchell',
                From: 'vendor@abc.com',
                To: 'john.mitchell@company.com',
                Subject: 'Contract Amendment - Vendor ABC',
                DateSent: '2024-02-15',
                FileName: 'Contract_Amendment_ABC.docx',
                FileType: 'DOCX',
                FileExtension: '.docx',
                ESIType: 'Document',
                Title: 'Contract Amendment - Vendor ABC',
                author: 'Legal Department',
                Confidentiality: 'Restricted',
                DateCreated: '2024-02-15'
            }
        ];

        const personData = this.processDataForPerson(sampleCsvData, 'John Mitchell');
        this.renderPersonDashboard(personData);
    }

    // Public API for loading real data
    loadPersonData(csvData, personIdentifier) {
        const personData = this.processDataForPerson(csvData, personIdentifier);
        if (personData) {
            this.renderPersonDashboard(personData);
        } else {
            console.error('Failed to process person data');
        }
    }
}

// Initialize the dashboard when the DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.personDashboard = new PersonDashboard();
});

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = PersonDashboard;
}