import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { GripVertical, Trash2, Edit, Plus, BookOpen } from "lucide-react";
import DeleteConfirmDialog from "./DeleteConfirmDialog";

interface Book {
  id: string;
  book_number: number | null;
  title: string;
  description: string | null;
  price: number;
  image_url: string;
  created_at: string;
}

const BooksManager = () => {
  const { toast } = useToast();
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);

  // Form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [bookNumber, setBookNumber] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  
  // Delete confirmation state
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [bookToDelete, setBookToDelete] = useState<{ id: string; imageUrl: string } | null>(null);
  const [draggedBookId, setDraggedBookId] = useState<string | null>(null);
  const [reordering, setReordering] = useState(false);

  useEffect(() => {
    fetchBooks();
  }, []);

  const fetchBooks = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("books")
        .select("*")
        .order("book_number", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false });

      if (error) throw error;
      setBooks(data || []);
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    }
  };

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setPrice("");
    setBookNumber("");
    setSelectedFile(null);
    setPreviewUrl(null);
    setEditingBook(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploading(true);

    try {
      let imageUrl = editingBook?.image_url || "";

      // Upload new image if selected
      if (selectedFile) {
        const fileExt = selectedFile.name.split(".").pop();
        const fileName = `${Math.random()}.${fileExt}`;
        const filePath = `${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from("book-images")
          .upload(filePath, selectedFile);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from("book-images")
          .getPublicUrl(filePath);

        imageUrl = publicUrl;
      }

      if (!imageUrl && !editingBook) {
        toast({
          title: "Error",
          description: "Please select an image",
          variant: "destructive",
        });
        setUploading(false);
        return;
      }

      const parsedBookNumber = bookNumber ? parseInt(bookNumber, 10) : null;
      if (parsedBookNumber !== null && (!Number.isInteger(parsedBookNumber) || parsedBookNumber < 1)) {
        toast({
          title: "Error",
          description: "Book number must be a positive whole number.",
          variant: "destructive",
        });
        setUploading(false);
        return;
      }

      const bookData = {
        title,
        description: description || null,
        price: parseFloat(price),
        book_number: parsedBookNumber,
        image_url: imageUrl,
      };

      if (editingBook) {
        const { error } = await supabase
          .from("books")
          .update(bookData)
          .eq("id", editingBook.id);

        if (error) throw error;

        toast({
          title: "Success",
          description: "Book updated successfully!",
        });
      } else {
        const nextBookNumber = books.reduce((max, book) => Math.max(max, book.book_number || 0), 0) + 1;
        const { error } = await supabase
          .from("books")
          .insert([{ ...bookData, book_number: parsedBookNumber ?? nextBookNumber }]);

        if (error) throw error;

        toast({
          title: "Success",
          description: "Book added successfully!",
        });
      }

      resetForm();
      setDialogOpen(false);
      fetchBooks();
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleEdit = (book: Book) => {
    setEditingBook(book);
    setTitle(book.title);
    setDescription(book.description || "");
    setPrice(book.price.toString());
    setBookNumber(book.book_number?.toString() || "");
    setPreviewUrl(book.image_url);
    setDialogOpen(true);
  };

  const handleDeleteClick = (bookId: string, imageUrl: string) => {
    setBookToDelete({ id: bookId, imageUrl });
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!bookToDelete) return;

    try {
      const filePath = bookToDelete.imageUrl.split("/").pop();
      if (filePath) {
        await supabase.storage.from("book-images").remove([filePath]);
      }

      const { error } = await supabase
        .from("books")
        .delete()
        .eq("id", bookToDelete.id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Book deleted successfully!",
      });

      fetchBooks();
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setDeleteDialogOpen(false);
      setBookToDelete(null);
    }
  };

  const handleReorder = async (targetBookId: string) => {
    if (!draggedBookId || draggedBookId === targetBookId || reordering) return;

    const previousBooks = books;
    const draggedIndex = books.findIndex((book) => book.id === draggedBookId);
    const targetIndex = books.findIndex((book) => book.id === targetBookId);
    if (draggedIndex === -1 || targetIndex === -1) return;

    const reorderedBooks = [...books];
    const [movedBook] = reorderedBooks.splice(draggedIndex, 1);
    reorderedBooks.splice(targetIndex, 0, movedBook);
    const highestBookNumber = Math.max(
      reorderedBooks.length,
      ...reorderedBooks.map((book) => book.book_number ?? 0)
    );
    const booksWithOrder = reorderedBooks.map((book, index) => ({
      ...book,
      book_number: highestBookNumber - index,
    }));

    setReordering(true);
    setBooks(booksWithOrder);

    try {
      const { error: clearError } = await supabase
        .from("books")
        .update({ book_number: null })
        .in("id", booksWithOrder.map((book) => book.id));
      if (clearError) throw clearError;

      const updates = booksWithOrder.map((book) =>
        supabase
          .from("books")
          .update({ book_number: book.book_number })
          .eq("id", book.id)
      );
      const results = await Promise.all(updates);
      const failedUpdate = results.find((result) => result.error);
      if (failedUpdate?.error) throw failedUpdate.error;

      toast({
        title: "Order updated",
        description: "Publication order saved successfully.",
      });
    } catch (error) {
      setBooks(previousBooks);
      toast({
        title: "Reorder failed",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setReordering(false);
      setDraggedBookId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={(open) => {
        setDialogOpen(open);
        if (!open) resetForm();
      }}>
        <DialogTrigger asChild>
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Add New Book
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingBook ? "Edit Book" : "Add New Book"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Title *</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="price">Price ($) *</Label>
              <Input
                id="price"
                type="number"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="book-number">Book number</Label>
              <Input
                id="book-number"
                type="number"
                min="1"
                step="1"
                value={bookNumber}
                onChange={(e) => setBookNumber(e.target.value)}
                placeholder="Leave blank to use the next number"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="image">Book Cover Image {!editingBook && "*"}</Label>
              <Input
                id="image"
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
              />
            </div>

            {previewUrl && (
              <div>
                <p className="text-sm text-muted-foreground mb-2">Preview:</p>
                <img
                  src={previewUrl}
                  alt="Preview"
                  className="max-w-xs rounded-lg shadow-md"
                />
              </div>
            )}

            <div className="flex gap-2 justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setDialogOpen(false);
                  resetForm();
                }}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={uploading}>
                {uploading ? "Saving..." : editingBook ? "Update" : "Add Book"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Books List */}
      <Card>
        <CardHeader>
          <CardTitle>Published Books ({books.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="space-y-2">
                  <div className="aspect-[3/4] bg-muted rounded-lg animate-pulse" />
                  <div className="h-4 bg-muted rounded animate-pulse" />
                </div>
              ))}
            </div>
          ) : books.length === 0 ? (
            <div className="text-center py-12">
              <BookOpen className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No books published yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {books.map((book) => (
                <Card
                  key={book.id}
                  draggable
                  onDragStart={(event) => {
                    setDraggedBookId(book.id);
                    event.dataTransfer.effectAllowed = "move";
                    event.dataTransfer.setData("text/plain", book.id);
                  }}
                  onDragOver={(event) => {
                    if (draggedBookId && draggedBookId !== book.id) {
                      event.preventDefault();
                      event.dataTransfer.dropEffect = "move";
                    }
                  }}
                  onDrop={(event) => {
                    event.preventDefault();
                    handleReorder(book.id);
                  }}
                  onDragEnd={() => setDraggedBookId(null)}
                  className={draggedBookId === book.id ? "cursor-grabbing opacity-60" : "cursor-grab"}
                >
                  <div className="relative aspect-[3/4] bg-muted">
                    <img
                      src={book.image_url}
                      alt={book.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute left-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-background/90 text-xs font-semibold shadow-sm">
                      <GripVertical className="mr-1 h-3.5 w-3.5 text-muted-foreground" />
                      {book.book_number || "—"}
                    </div>
                  </div>
                  <CardContent className="space-y-1.5 p-3">
                    <h3 className="line-clamp-1 text-sm font-semibold">{book.title}</h3>
                    <p className="line-clamp-2 text-xs text-muted-foreground">
                      {book.description}
                    </p>
                    <p className="text-sm font-bold text-primary">
                      ${book.price.toFixed(2)}
                    </p>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        disabled={reordering}
                        onClick={() => handleEdit(book)}
                      >
                        <Edit className="mr-1 h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        className="flex-1"
                        disabled={reordering}
                        onClick={() => handleDeleteClick(book.id, book.image_url)}
                      >
                        <Trash2 className="mr-1 h-3.5 w-3.5" />
                        Delete
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <DeleteConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={confirmDelete}
        title="Delete Book"
        description="Are you sure you want to delete this book? This action cannot be undone."
      />
    </div>
  );
};

export default BooksManager;
