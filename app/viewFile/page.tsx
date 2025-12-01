'use client';

import { useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';

export default function ViewFile() {
    const [fileContent, setFileContent] = useState<string>('');
    const [loading, setLoading] = useState(true);
    const [contentType, setContentType] = useState<string>('');
    const [isEditing, setIsEditing] = useState(false);
    const [editedContent, setEditedContent] = useState<string>('');
    const searchParams = useSearchParams();
    const router = useRouter();
    
    const fileName = searchParams.get('name') || '';
    const filePath = searchParams.get('path') || '';
    
    const API_BASE = 'http://localhost:80';

    useEffect(() => {
        fetchFileContent();
    }, []);

    const fetchFileContent = async () => {
        if (!filePath || !fileName) return;
        
        try {
            const pathParts = filePath.split('/');
            pathParts.pop(); // Remove filename
            const folderPath = pathParts.join('/');
            
            const res = await fetch(`${API_BASE}/getContents/path/${folderPath}?fileName=${fileName}`);
            const contentTypeHeader = res.headers.get('content-type') || '';
            setContentType(contentTypeHeader);
            
            if (contentTypeHeader.startsWith('image/')) {
                // Blob -> videos
                const blob = await res.blob();
                const url = URL.createObjectURL(blob);
                setFileContent(url);
            } else if (contentTypeHeader.startsWith('video/')) {
                // Blob -> videos
                const blob = await res.blob();
                const url = URL.createObjectURL(blob);
                setFileContent(url);
            } else if (contentTypeHeader.startsWith('audio/')) {
                // Blob -> Audio
                const blob = await res.blob();
                const url = URL.createObjectURL(blob);
                setFileContent(url);
            } else {
                // Text files (or code)
                const blob = await res.blob();
                const text = await blob.text();
                setFileContent(text);
            }
        } catch (error) {
            console.error('Error fetching file:', error);
            setFileContent('Error loading file content');
        } finally {
            setLoading(false);
        }
    };

    const saveFile = async () => {
        try {
            const pathParts = filePath.split('/');
            pathParts.pop(); // Remove filename
            const folderPath = pathParts.join('/');
            
            const encoder = new TextEncoder();
            const bodyData = encoder.encode(editedContent);
            
            const res = await fetch(`${API_BASE}/updateContent/path/${folderPath}?fileName=${fileName}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/octet-stream'
                },
                body: bodyData
            });
            
            if (res.ok) {
                setFileContent(editedContent);
                setIsEditing(false);
                alert('File saved successfully!');
            } else {
                alert('Failed to save file');
            }
        } catch (error) {
            console.error('Error saving file:', error);
            alert('Error saving file');
        }
    };

    const renderContent = () => {
        if (contentType.startsWith('image/')) {
            return <img src={fileContent} alt={fileName} className="max-w-full h-auto" />;
        } else if (contentType.startsWith('video/')) {
            return (
                <video controls className="max-w-full">
                    <source src={fileContent} type={contentType} />
                    Your browser does not support the video tag.
                </video>
            );
        } else if (contentType.startsWith('audio/')) {
            return (
                <audio controls className="w-full">
                    <source src={fileContent} type={contentType} />
                    Your browser does not support the audio tag.
                </audio>
            );
        } else {
            // Text content with editing capability
            if (isEditing) {
                return (
                    <textarea
                        value={editedContent}
                        onChange={(e) => setEditedContent(e.target.value)}
                        className="w-full h-[500px] p-2 font-mono text-sm text-gray-900 border border-gray-300 rounded"
                    />
                );
            } else {
                return <pre className="whitespace-pre-wrap text-sm text-gray-900">{fileContent}</pre>;
            }
        }
    };

    return (
        <div className="min-h-screen bg-gray-100 p-8">
            <div className="max-w-4xl mx-auto bg-white rounded-lg shadow-lg p-6">
                <div className="mb-4 flex items-center justify-between">
                    <h1 className="text-2xl font-bold text-gray-900">{fileName}</h1>
                    {!contentType.startsWith('image/') && !contentType.startsWith('video/') && !contentType.startsWith('audio/') && (
                        <div className="flex gap-2">
                            {isEditing ? (
                                <>
                                    <button
                                        onClick={saveFile}
                                        className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
                                    >
                                        Save
                                    </button>
                                    <button
                                        onClick={() => {
                                            setIsEditing(false);
                                            setEditedContent(fileContent);
                                        }}
                                        className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600"
                                    >
                                        Cancel
                                    </button>
                                </>
                            ) : (
                                <button
                                    onClick={() => {
                                        setIsEditing(true);
                                        setEditedContent(fileContent);
                                    }}
                                    className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
                                >
                                    Edit
                                </button>
                            )}
                        </div>
                    )}
                </div>
                
                {loading ? (
                    <p className="text-gray-900">Loading file content...</p>
                ) : (
                    <div className="border border-gray-300 rounded p-4 bg-gray-50 max-h-[600px] overflow-auto">
                        {renderContent()}
                    </div>
                )}
            </div>
        </div>
    );
}