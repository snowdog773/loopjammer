import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { trackTypes } from "@/data/trackTypes";

interface NewTrackModalProps {
  handleAddTrack: (trackTypeId: string) => void;
}

export function NewTrackModal({ handleAddTrack }: NewTrackModalProps) {
  return (
    <Dialog>
      <form>
        <DialogTrigger asChild>
          <Button variant="outline">Add Track</Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Select Track Type</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4">
            {trackTypes.map((trackType) => (
              <DialogClose asChild key={trackType.id}>
                <Button onClick={() => handleAddTrack(trackType.id)}>
                  {trackType.name}
                </Button>
              </DialogClose>
            ))}
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </form>
    </Dialog>
  );
}
